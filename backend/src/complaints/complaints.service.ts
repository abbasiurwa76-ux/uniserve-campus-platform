import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, Brackets, EntityManager } from 'typeorm';
import * as path from 'path';
import * as fs from 'fs';
import { Complaint } from '../database/entities/complaint.entity';
import { ComplaintComment } from '../database/entities/complaint-comment.entity';
import { ComplaintStatusHistory } from '../database/entities/complaint-status-history.entity';
import { Attachment } from '../database/entities/attachment.entity';
import { User } from '../database/entities/user.entity';
import { Department } from '../database/entities/department.entity';
import {
  ComplaintStatus,
  ModerationStatus,
  UserRole,
  Priority,
  isValidStatusTransition,
} from '../common/enums';
import { AuthUser } from '../common/types/auth-user';
import {
  CreateComplaintDto,
  UpdateComplaintStatusDto,
  CreateCommentDto,
  AssignComplaintDto,
  RouteComplaintDto,
  SubmitFeedbackDto,
  QueryComplaintsDto,
  ReopenComplaintDto,
} from './dto';
import { AiService } from '../ai/ai.service';
import { NotificationsService } from '../notifications/notifications.service';

export const COMPLAINT_UPLOAD_DIR = path.resolve(process.cwd(), 'uploads', 'complaints');

const ASSIGNABLE_STATUSES = [
  ComplaintStatus.SUBMITTED,
  ComplaintStatus.ASSIGNED,
  ComplaintStatus.IN_PROGRESS,
  ComplaintStatus.REOPENED,
];

const SORT_COLUMNS: Record<string, string> = {
  createdAt: 'complaint.createdAt',
  updatedAt: 'complaint.updatedAt',
  priority: 'complaint.priority',
  status: 'complaint.status',
};

const label = (s: string) => s.replace(/_/g, ' ').toLowerCase();

@Injectable()
export class ComplaintsService {
  private readonly logger = new Logger(ComplaintsService.name);

  constructor(
    @InjectRepository(Complaint)
    private readonly complaintRepository: Repository<Complaint>,
    @InjectRepository(ComplaintComment)
    private readonly commentRepository: Repository<ComplaintComment>,
    @InjectRepository(ComplaintStatusHistory)
    private readonly historyRepository: Repository<ComplaintStatusHistory>,
    @InjectRepository(Attachment)
    private readonly attachmentRepository: Repository<Attachment>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Department)
    private readonly departmentRepository: Repository<Department>,
    private readonly dataSource: DataSource,
    private readonly aiService: AiService,
    private readonly notifications: NotificationsService,
  ) {}

  // =====================================================================
  // Create + AI routing
  // =====================================================================

  async create(dto: CreateComplaintDto, user: AuthUser, files?: Express.Multer.File[]) {
    const { title, description, priority, departmentId, location } = dto;

    if (departmentId) {
      const department = await this.departmentRepository.findOne({
        where: { id: departmentId, isActive: true },
      });
      if (!department) {
        this.removeUploadedFiles(files);
        throw new BadRequestException('Selected department does not exist');
      }
    }

    // Classification happens outside the DB transaction (pure CPU work).
    const classification =
      !departmentId && this.aiService.isModelLoaded()
        ? await this.aiService.classifyComplaint(title, description).catch((err) => {
            this.logger.warn(`AI classification failed: ${err?.message}`);
            return null;
          })
        : null;

    // Spam / abuse screen before anything is routed.
    const screen = await this.aiService.autoModerate(title, description);
    const heldAsSpam = screen.moderationStatus === ModerationStatus.SPAM;

    let routedDepartmentId: string | null = departmentId ?? null;
    let finalPriority = priority ?? Priority.MEDIUM;
    let routingNote = departmentId
      ? 'Department selected manually by submitter'
      : 'Awaiting routing';

    if (classification) {
      const pct = Math.round(classification.confidence * 100);
      if (!classification.needsManualReview && classification.departmentId) {
        routedDepartmentId = classification.departmentId;
        routingNote = `AI routed to ${classification.department} (${pct}% confidence)`;
      } else {
        routingNote = `AI suggested ${classification.department} (${pct}% confidence) - below threshold, sent for manual review`;
      }
      // AI may escalate (never lower) the priority chosen by the submitter.
      const rank = [Priority.LOW, Priority.MEDIUM, Priority.HIGH, Priority.URGENT];
      if (rank.indexOf(classification.priority) > rank.indexOf(finalPriority)) {
        finalPriority = classification.priority;
      }
    }

    if (heldAsSpam) {
      routedDepartmentId = null;
      routingNote = `${screen.aiReviewNote}. An admin will check it before it is routed`;
    }

    const complaintId = await this.dataSource.transaction(async (manager) => {
      const complaint = manager.create(Complaint, {
        title,
        description,
        location: location || null,
        priority: finalPriority,
        submittedById: user.id,
        departmentId: routedDepartmentId,
        predictedDepartment: classification?.department ?? null,
        aiConfidence: classification?.confidence ?? null,
        status: ComplaintStatus.SUBMITTED,
        moderationStatus: screen.moderationStatus,
        aiSpamScore: screen.aiSpamScore,
        aiReviewNote: screen.aiReviewNote,
      });
      await manager.save(complaint);

      await manager.save(
        manager.create(ComplaintStatusHistory, {
          complaintId: complaint.id,
          oldStatus: ComplaintStatus.SUBMITTED, // creation entry: SUBMITTED -> SUBMITTED
          newStatus: ComplaintStatus.SUBMITTED,
          changedById: user.id,
          notes: routingNote,
        }),
      );

      if (files?.length) {
        await this.saveAttachments(manager, complaint.id, files);
      }
      return complaint.id;
    });

    // Duplicate hint for officers (best effort, outside the transaction).
    let duplicateNote = '';
    if (routedDepartmentId) {
      const duplicate = await this.aiService
        .detectDuplicate(title, description, routedDepartmentId)
        .catch(() => null);
      if (duplicate && duplicate.id !== complaintId) {
        duplicateNote = ` Possible duplicate of "${duplicate.title}".`;
        await this.historyRepository.save(
          this.historyRepository.create({
            complaintId,
            oldStatus: ComplaintStatus.SUBMITTED,
            newStatus: ComplaintStatus.SUBMITTED,
            changedById: user.id,
            notes: `AI duplicate check: similar to open complaint "${duplicate.title}" (${duplicate.id})`,
          }),
        );
      }
    }

    // Notifications
    await this.notifications.notifyUser(user.id, {
      title: 'Complaint received',
      message: `"${title}" was submitted. ${routingNote}.`,
      type: 'SUCCESS',
      relatedEntityType: 'Complaint',
      relatedEntityId: complaintId,
    });
    if (routedDepartmentId) {
      await this.notifications.notifyDepartment(routedDepartmentId, {
        title: `New ${label(finalPriority)} priority complaint`,
        message: `"${title}" was routed to your department.${duplicateNote}`,
        type: 'ACTION',
        relatedEntityType: 'Complaint',
        relatedEntityId: complaintId,
      });
    } else if (heldAsSpam) {
      await this.notifications.notifyRoles([UserRole.ADMIN], {
        title: 'Complaint held as possible spam',
        message: `"${title}": ${screen.aiReviewNote}.`,
        type: 'WARNING',
        relatedEntityType: 'Complaint',
        relatedEntityId: complaintId,
      });
    } else {
      await this.notifications.notifyRoles([UserRole.ADMIN], {
        title: 'Complaint needs manual routing',
        message: `"${title}" could not be routed automatically. ${routingNote}.`,
        type: 'ACTION',
        relatedEntityType: 'Complaint',
        relatedEntityId: complaintId,
      });
    }

    return this.findOne(complaintId, user);
  }

  // =====================================================================
  // Read
  // =====================================================================

  async findAll(query: QueryComplaintsDto, user: AuthUser) {
    const {
      page = 1,
      limit = 10,
      status,
      priority,
      departmentId,
      assignedToId,
      unrouted,
      search,
      sortBy = 'createdAt',
      sortOrder = 'DESC',
    } = query;

    const qb = this.complaintRepository
      .createQueryBuilder('complaint')
      .leftJoinAndSelect('complaint.submittedBy', 'submittedBy')
      .leftJoinAndSelect('complaint.department', 'department')
      .leftJoinAndSelect('complaint.assignedTo', 'assignedTo');

    this.applyVisibility(qb, user);
    // Held-as-spam complaints live in the admin Spam queue, not the working list.
    if (user.role !== UserRole.STUDENT && user.role !== UserRole.FACULTY) {
      qb.andWhere('complaint.moderationStatus <> :spam', { spam: ModerationStatus.SPAM });
    }

    if (status) qb.andWhere('complaint.status = :status', { status });
    if (priority) qb.andWhere('complaint.priority = :priority', { priority });
    if (departmentId) qb.andWhere('complaint.departmentId = :departmentId', { departmentId });
    if (assignedToId) qb.andWhere('complaint.assignedToId = :assignedToId', { assignedToId });
    if (unrouted) qb.andWhere('complaint.departmentId IS NULL');
    if (search) {
      qb.andWhere(
        new Brackets((w) =>
          w
            .where('complaint.title ILIKE :search')
            .orWhere('complaint.description ILIKE :search')
            .orWhere('complaint.location ILIKE :search'),
        ),
        { search: `%${search.replace(/[%_\\]/g, '\\$&')}%` },
      );
    }

    qb.orderBy(SORT_COLUMNS[sortBy] ?? 'complaint.createdAt', sortOrder === 'ASC' ? 'ASC' : 'DESC');

    const [data, total] = await qb
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      data: data.map((c) => this.stripSensitive(c, user)),
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) || 1 },
    };
  }

  async findOne(id: string, user: AuthUser) {
    const complaint = await this.complaintRepository.findOne({
      where: { id },
      relations: {
        submittedBy: true,
        department: true,
        assignedTo: true,
        attachments: true,
        comments: { user: true },
        statusHistory: { changedBy: true },
      },
      order: {
        comments: { createdAt: 'ASC' },
        statusHistory: { changedAt: 'ASC' },
      },
    });

    if (!complaint || !this.canView(complaint, user)) {
      // 404 instead of 403 so complaint ids cannot be probed.
      throw new NotFoundException('Complaint not found');
    }

    if (!this.isStaff(user)) {
      complaint.comments = complaint.comments.filter((c) => !c.isInternal);
    }

    return this.stripSensitive(complaint, user);
  }

  async getOverdueComplaints(user: AuthUser, departmentId?: string) {
    const qb = this.complaintRepository
      .createQueryBuilder('complaint')
      .leftJoinAndSelect('complaint.submittedBy', 'submittedBy')
      .leftJoinAndSelect('complaint.department', 'department')
      .leftJoinAndSelect('complaint.assignedTo', 'assignedTo')
      .where('complaint.isOverdue = true')
      .andWhere('complaint.status NOT IN (:...done)', {
        done: [ComplaintStatus.RESOLVED, ComplaintStatus.CLOSED, ComplaintStatus.REJECTED],
      })
      .orderBy('complaint.dueDate', 'ASC');

    if (user.role === UserRole.DEPARTMENT_OFFICER) {
      qb.andWhere('complaint.departmentId = :own', { own: user.departmentId });
    } else if (departmentId) {
      qb.andWhere('complaint.departmentId = :departmentId', { departmentId });
    }
    return qb.getMany();
  }

  // =====================================================================
  // Officer / admin workflow
  // =====================================================================

  async updateStatus(id: string, dto: UpdateComplaintStatusDto, user: AuthUser) {
    const complaint = await this.getForStaffAction(id, user);

    if (!isValidStatusTransition(complaint.status, dto.status)) {
      throw new UnprocessableEntityException(
        `Cannot change status from ${complaint.status} to ${dto.status}`,
      );
    }
    if (dto.status === ComplaintStatus.ASSIGNED && !complaint.assignedToId) {
      throw new BadRequestException('Use the assign action to assign an officer');
    }
    if (dto.status === ComplaintStatus.REJECTED && !dto.notes) {
      throw new BadRequestException('Please give a reason when rejecting a complaint');
    }

    const oldStatus = complaint.status;
    await this.dataSource.transaction(async (manager) => {
      complaint.status = dto.status;
      if (dto.status === ComplaintStatus.RESOLVED) complaint.resolvedAt = new Date();
      if (
        [ComplaintStatus.RESOLVED, ComplaintStatus.CLOSED, ComplaintStatus.REJECTED].includes(
          dto.status,
        )
      ) {
        complaint.isOverdue = false;
      }
      await manager.save(complaint);
      await manager.save(
        manager.create(ComplaintStatusHistory, {
          complaintId: id,
          oldStatus,
          newStatus: dto.status,
          changedById: user.id,
          notes: dto.notes,
        }),
      );
    });

    await this.notifications.notifyUser(complaint.submittedById, {
      title: `Complaint ${label(dto.status)}`,
      message:
        `"${complaint.title}" moved from ${label(oldStatus)} to ${label(dto.status)}.` +
        (dto.notes ? ` Note: ${dto.notes}` : '') +
        (dto.status === ComplaintStatus.RESOLVED
          ? ' Please confirm and rate the resolution, or reopen it.'
          : ''),
      type: dto.status === ComplaintStatus.REJECTED ? 'WARNING' : 'INFO',
      relatedEntityType: 'Complaint',
      relatedEntityId: id,
    });

    return this.findOne(id, user);
  }

  async assign(id: string, dto: AssignComplaintDto, user: AuthUser) {
    const complaint = await this.getForStaffAction(id, user);

    if (!ASSIGNABLE_STATUSES.includes(complaint.status)) {
      throw new UnprocessableEntityException(
        `A ${label(complaint.status)} complaint cannot be assigned`,
      );
    }

    const officer = await this.userRepository.findOne({ where: { id: dto.officerId } });
    if (!officer || officer.role !== UserRole.DEPARTMENT_OFFICER || !officer.isActive) {
      throw new BadRequestException('Selected user is not an active department officer');
    }

    // Officers can only hand work to colleagues in their own department.
    const targetDepartment = complaint.departmentId ?? officer.departmentId;
    if (officer.departmentId !== targetDepartment) {
      throw new BadRequestException("The officer must belong to the complaint's department");
    }
    if (user.role === UserRole.DEPARTMENT_OFFICER && officer.departmentId !== user.departmentId) {
      throw new ForbiddenException('You can only assign officers from your own department');
    }

    const oldStatus = complaint.status;
    await this.dataSource.transaction(async (manager) => {
      complaint.assignedToId = officer.id;
      complaint.departmentId = targetDepartment;
      complaint.status = ComplaintStatus.ASSIGNED;
      await manager.save(complaint);
      await manager.save(
        manager.create(ComplaintStatusHistory, {
          complaintId: id,
          oldStatus,
          newStatus: ComplaintStatus.ASSIGNED,
          changedById: user.id,
          notes: dto.notes || `Assigned to ${officer.name}`,
        }),
      );
    });

    await this.notifications.notifyUser(officer.id, {
      title: 'Complaint assigned to you',
      message: `"${complaint.title}" (${label(complaint.priority)} priority) is now yours.`,
      type: 'ACTION',
      relatedEntityType: 'Complaint',
      relatedEntityId: id,
    });
    await this.notifications.notifyUser(complaint.submittedById, {
      title: 'Officer assigned',
      message: `${officer.name} is now handling "${complaint.title}".`,
      type: 'INFO',
      relatedEntityType: 'Complaint',
      relatedEntityId: id,
    });

    return this.findOne(id, user);
  }

  /**
   * Manual routing: admins route complaints the AI could not, and officers can
   * forward a complaint that landed in the wrong department.
   */
  async route(id: string, dto: RouteComplaintDto, user: AuthUser) {
    const complaint = await this.getForStaffAction(id, user, { allowUnrouted: true });

    if (!ASSIGNABLE_STATUSES.includes(complaint.status)) {
      throw new UnprocessableEntityException(
        `A ${label(complaint.status)} complaint cannot be re-routed`,
      );
    }
    if (complaint.departmentId === dto.departmentId) {
      throw new BadRequestException('Complaint is already in this department');
    }

    const department = await this.departmentRepository.findOne({
      where: { id: dto.departmentId, isActive: true },
    });
    if (!department) throw new BadRequestException('Department not found or inactive');

    const previous = complaint.departmentId;
    const oldStatus = complaint.status;
    await this.dataSource.transaction(async (manager) => {
      complaint.departmentId = department.id;
      complaint.assignedToId = null;
      complaint.status =
        oldStatus === ComplaintStatus.REOPENED
          ? ComplaintStatus.REOPENED
          : ComplaintStatus.SUBMITTED;
      await manager.save(complaint);
      await manager.save(
        manager.create(ComplaintStatusHistory, {
          complaintId: id,
          oldStatus,
          newStatus: complaint.status,
          changedById: user.id,
          notes: `${previous ? 'Forwarded' : 'Routed'} to ${department.name}${dto.notes ? `: ${dto.notes}` : ''}`,
        }),
      );
    });

    await this.notifications.notifyDepartment(department.id, {
      title: 'Complaint routed to your department',
      message: `"${complaint.title}" was ${previous ? 'forwarded' : 'routed'} to ${department.name}.`,
      type: 'ACTION',
      relatedEntityType: 'Complaint',
      relatedEntityId: id,
    });
    await this.notifications.notifyUser(complaint.submittedById, {
      title: 'Complaint routed',
      message: `"${complaint.title}" is now with ${department.name}.`,
      type: 'INFO',
      relatedEntityType: 'Complaint',
      relatedEntityId: id,
    });

    return this.findOne(id, user);
  }

  // =====================================================================
  // Conversation
  // =====================================================================

  async addComment(id: string, dto: CreateCommentDto, user: AuthUser) {
    const complaint = await this.complaintRepository.findOne({ where: { id } });
    if (!complaint || !this.canView(complaint, user)) {
      throw new NotFoundException('Complaint not found');
    }
    if (dto.isInternal && !this.isStaff(user)) {
      throw new ForbiddenException('Only staff can add internal notes');
    }
    if (complaint.status === ComplaintStatus.CLOSED) {
      throw new BadRequestException('Closed complaints cannot receive new comments');
    }

    const comment = await this.commentRepository.save(
      this.commentRepository.create({
        complaintId: id,
        userId: user.id,
        content: dto.content,
        isInternal: !!dto.isInternal,
      }),
    );

    const payload = {
      title: 'New comment on complaint',
      message: `${user.name}: ${dto.content.slice(0, 140)}`,
      type: 'INFO' as const,
      relatedEntityType: 'Complaint',
      relatedEntityId: id,
    };
    if (user.id === complaint.submittedById) {
      // Submitter wrote -> tell the assigned officer, or the whole department.
      if (complaint.assignedToId)
        await this.notifications.notifyUser(complaint.assignedToId, payload);
      else await this.notifications.notifyDepartment(complaint.departmentId, payload);
    } else if (!comment.isInternal) {
      await this.notifications.notifyUser(complaint.submittedById, payload);
    }

    return this.commentRepository.findOne({ where: { id: comment.id }, relations: { user: true } });
  }

  async getComments(id: string, user: AuthUser) {
    const complaint = await this.complaintRepository.findOne({ where: { id } });
    if (!complaint || !this.canView(complaint, user)) {
      throw new NotFoundException('Complaint not found');
    }

    const qb = this.commentRepository
      .createQueryBuilder('comment')
      .leftJoinAndSelect('comment.user', 'user')
      .where('comment.complaintId = :id', { id })
      .orderBy('comment.createdAt', 'ASC');

    if (!this.isStaff(user)) qb.andWhere('comment.isInternal = false');
    return qb.getMany();
  }

  // =====================================================================
  // Submitter actions
  // =====================================================================

  /** Rating a RESOLVED complaint confirms the fix and closes it. */
  async submitFeedback(id: string, dto: SubmitFeedbackDto, user: AuthUser) {
    const complaint = await this.complaintRepository.findOne({
      where: { id, submittedById: user.id },
    });
    if (!complaint) throw new NotFoundException('Complaint not found');

    if (complaint.status !== ComplaintStatus.RESOLVED) {
      throw new BadRequestException('You can only rate a resolved complaint');
    }

    await this.dataSource.transaction(async (manager) => {
      complaint.studentRating = dto.rating;
      complaint.studentFeedback = dto.feedback || null;
      complaint.status = ComplaintStatus.CLOSED;
      await manager.save(complaint);
      await manager.save(
        manager.create(ComplaintStatusHistory, {
          complaintId: id,
          oldStatus: ComplaintStatus.RESOLVED,
          newStatus: ComplaintStatus.CLOSED,
          changedById: user.id,
          notes: `Resolution confirmed by submitter (rated ${dto.rating}/5)`,
        }),
      );
    });

    if (complaint.assignedToId) {
      await this.notifications.notifyUser(complaint.assignedToId, {
        title: `Rated ${dto.rating}/5`,
        message: `"${complaint.title}" was closed by the submitter.${dto.feedback ? ` "${dto.feedback}"` : ''}`,
        type: dto.rating >= 3 ? 'SUCCESS' : 'WARNING',
        relatedEntityType: 'Complaint',
        relatedEntityId: id,
      });
    }

    return this.findOne(id, user);
  }

  async reopen(id: string, dto: ReopenComplaintDto, user: AuthUser) {
    const complaint = await this.complaintRepository.findOne({
      where: { id, submittedById: user.id },
    });
    if (!complaint) throw new NotFoundException('Complaint not found');

    if (![ComplaintStatus.RESOLVED, ComplaintStatus.REJECTED].includes(complaint.status)) {
      throw new BadRequestException('Only resolved or rejected complaints can be reopened');
    }
    if (complaint.reopenCount >= 1) {
      throw new BadRequestException('A complaint can only be reopened once');
    }

    const oldStatus = complaint.status;
    await this.dataSource.transaction(async (manager) => {
      complaint.status = ComplaintStatus.REOPENED;
      complaint.reopenCount += 1;
      complaint.resolvedAt = null;
      await manager.save(complaint);
      await manager.save(
        manager.create(ComplaintStatusHistory, {
          complaintId: id,
          oldStatus,
          newStatus: ComplaintStatus.REOPENED,
          changedById: user.id,
          notes: dto.reason,
        }),
      );
    });

    const payload = {
      title: 'Complaint reopened',
      message: `"${complaint.title}" was reopened: ${dto.reason}`,
      type: 'ACTION' as const,
      relatedEntityType: 'Complaint',
      relatedEntityId: id,
    };
    if (complaint.assignedToId)
      await this.notifications.notifyUser(complaint.assignedToId, payload);
    else await this.notifications.notifyDepartment(complaint.departmentId, payload);

    return this.findOne(id, user);
  }

  // =====================================================================
  // Attachments
  // =====================================================================

  async uploadAttachments(id: string, files: Express.Multer.File[], user: AuthUser) {
    const complaint = await this.complaintRepository.findOne({
      where: { id },
      relations: { attachments: true },
    });
    if (!complaint || !this.canView(complaint, user)) {
      this.removeUploadedFiles(files);
      throw new NotFoundException('Complaint not found');
    }
    if (!files?.length) throw new BadRequestException('No files uploaded');
    if (complaint.attachments.length + files.length > 10) {
      this.removeUploadedFiles(files);
      throw new BadRequestException('A complaint can have at most 10 attachments');
    }

    return this.saveAttachments(this.dataSource.manager, id, files);
  }

  /** Resolve an attachment for download after the same visibility check as the complaint. */
  async getAttachmentFile(id: string, attachmentId: string, user: AuthUser) {
    const complaint = await this.complaintRepository.findOne({ where: { id } });
    if (!complaint || !this.canView(complaint, user)) {
      throw new NotFoundException('Attachment not found');
    }
    const attachment = await this.attachmentRepository.findOne({
      where: { id: attachmentId, complaintId: id },
    });
    if (!attachment) throw new NotFoundException('Attachment not found');

    // Defence against path traversal: the stored path must live inside the upload dir.
    const absolute = path.resolve(attachment.filePath);
    if (!absolute.startsWith(COMPLAINT_UPLOAD_DIR + path.sep) || !fs.existsSync(absolute)) {
      throw new NotFoundException('Attachment not found');
    }
    return { absolute, attachment };
  }

  // =====================================================================
  // Helpers
  // =====================================================================

  private isStaff(user: AuthUser) {
    return user.role === UserRole.ADMIN || user.role === UserRole.DEPARTMENT_OFFICER;
  }

  /** Students & faculty: own complaints. Officers: their department + assigned. Admin: all. */
  private canView(complaint: Complaint, user: AuthUser) {
    if (user.role === UserRole.ADMIN) return true;
    if (complaint.submittedById === user.id) return true;
    if (user.role === UserRole.DEPARTMENT_OFFICER) {
      return (
        complaint.assignedToId === user.id ||
        (!!user.departmentId && complaint.departmentId === user.departmentId)
      );
    }
    return false;
  }

  private applyVisibility(
    qb: ReturnType<Repository<Complaint>['createQueryBuilder']>,
    user: AuthUser,
  ) {
    if (user.role === UserRole.ADMIN) return;
    if (user.role === UserRole.DEPARTMENT_OFFICER) {
      qb.andWhere(
        new Brackets((w) => {
          w.where('complaint.assignedToId = :uid', { uid: user.id });
          if (user.departmentId) {
            w.orWhere('complaint.departmentId = :deptId', { deptId: user.departmentId });
          }
        }),
      );
      return;
    }
    qb.andWhere('complaint.submittedById = :uid', { uid: user.id });
  }

  /**
   * Load a complaint for a staff action and enforce department scope:
   * officers may only act on complaints of their own department (or assigned to them).
   */
  private async getForStaffAction(
    id: string,
    user: AuthUser,
    opts: { allowUnrouted?: boolean } = {},
  ) {
    if (!this.isStaff(user)) throw new ForbiddenException('Only staff can perform this action');

    const complaint = await this.complaintRepository.findOne({ where: { id } });
    if (!complaint) throw new NotFoundException('Complaint not found');

    if (user.role === UserRole.DEPARTMENT_OFFICER) {
      const inScope =
        complaint.assignedToId === user.id ||
        (!!user.departmentId && complaint.departmentId === user.departmentId);
      if (!inScope) {
        if (!this.canView(complaint, user)) throw new NotFoundException('Complaint not found');
        throw new ForbiddenException('This complaint belongs to another department');
      }
    }
    if (!opts.allowUnrouted && !complaint.departmentId && user.role !== UserRole.ADMIN) {
      throw new BadRequestException('Route the complaint to a department first');
    }
    return complaint;
  }

  /** Hide submitter contact details from nobody but keep internal fields off non-staff payloads. */
  private stripSensitive(complaint: Complaint, user: AuthUser) {
    if (!this.isStaff(user)) {
      // Students do not need officers' e-mail addresses or the raw AI confidence internals.
      if (complaint.assignedTo) {
        complaint.assignedTo = {
          id: complaint.assignedTo.id,
          name: complaint.assignedTo.name,
        } as User;
      }
    }
    if (complaint.attachments) {
      complaint.attachments.forEach((a) => {
        // Never expose server file-system paths.
        (a as Partial<Attachment>).filePath = undefined;
      });
    }
    return complaint;
  }

  private async saveAttachments(
    manager: EntityManager,
    complaintId: string,
    files: Express.Multer.File[],
  ) {
    const attachments = files.map((file) =>
      manager.create(Attachment, {
        fileName: path.basename(file.originalname).slice(0, 255),
        filePath: file.path,
        fileType: file.mimetype,
        fileSize: file.size,
        complaintId,
      }),
    );
    const saved = await manager.save(attachments);
    saved.forEach((a) => ((a as Partial<Attachment>).filePath = undefined));
    return saved;
  }

  private removeUploadedFiles(files?: Express.Multer.File[]) {
    files?.forEach((f) => fs.promises.unlink(f.path).catch(() => undefined));
  }
}
