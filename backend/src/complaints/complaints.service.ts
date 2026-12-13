import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  UnprocessableEntityException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, ILike } from 'typeorm';
import { Complaint } from '../database/entities/complaint.entity';
import { ComplaintComment } from '../database/entities/complaint-comment.entity';
import { ComplaintStatusHistory } from '../database/entities/complaint-status-history.entity';
import { Attachment } from '../database/entities/attachment.entity';
import { User } from '../database/entities/user.entity';
import { Department } from '../database/entities/department.entity';
import {
  ComplaintStatus,
  UserRole,
  Priority,
  isValidStatusTransition,
} from '../common/enums';
import {
  CreateComplaintDto,
  UpdateComplaintStatusDto,
  CreateCommentDto,
  AssignComplaintDto,
  SubmitFeedbackDto,
  QueryComplaintsDto,
  ReopenComplaintDto,
} from './dto';
import { AiService } from '../ai/ai.service';

@Injectable()
export class ComplaintsService {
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
    @Inject(forwardRef(() => AiService))
    private readonly aiService: AiService,
  ) {}

  async create(
    createComplaintDto: CreateComplaintDto,
    userId: string,
    files?: Express.Multer.File[],
  ) {
    const { title, description, priority, departmentId } = createComplaintDto;

    // If manual department selection, validate it
    if (departmentId) {
      const department = await this.departmentRepository.findOne({
        where: { id: departmentId },
      });
      if (!department) {
        throw new BadRequestException('Invalid department');
      }
    }

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Create complaint
      const complaint = this.complaintRepository.create({
        title,
        description,
        priority: priority || Priority.MEDIUM,
        submittedById: userId,
        departmentId: departmentId || null,
        status: ComplaintStatus.SUBMITTED,
      });

      await queryRunner.manager.save(complaint);

      // AI Classification (if no manual department)
      if (!departmentId && this.aiService.isModelLoaded()) {
        try {
          const classification = await this.aiService.classifyComplaint(
            title,
            description,
          );

          if (classification && !classification.needsManualReview) {
            complaint.departmentId = classification.departmentId || null;
            complaint.predictedDepartment = classification.department || null;
            complaint.aiConfidence = classification.confidence || null;
            
            // Update priority if AI suggests higher priority
            if (classification.priority === Priority.URGENT || 
                classification.priority === Priority.HIGH) {
              complaint.priority = classification.priority;
            }

            await queryRunner.manager.save(complaint);
          }
        } catch (aiError) {
          // Log but don't fail the complaint creation
          console.error('AI classification failed:', aiError);
        }
      }

      // Create status history
      const history = this.historyRepository.create({
        complaintId: complaint.id,
        oldStatus: null as any,
        newStatus: ComplaintStatus.SUBMITTED,
        changedById: userId,
        notes: 'Complaint submitted',
      });

      await queryRunner.manager.save(history);

      // Handle file uploads
      if (files && files.length > 0) {
        const attachments = files.map((file) =>
          this.attachmentRepository.create({
            fileName: file.originalname,
            filePath: file.path,
            fileType: file.mimetype,
            fileSize: file.size,
            complaintId: complaint.id,
          }),
        );

        await queryRunner.manager.save(attachments);
      }

      await queryRunner.commitTransaction();

      // Reload with relations
      return this.findOne(complaint.id);
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async findAll(query: QueryComplaintsDto, userId: string, userRole: UserRole) {
    const {
      page = 1,
      limit = 10,
      status,
      priority,
      departmentId,
      submittedById,
      assignedToId,
      search,
      sortBy = 'created_at',
      sortOrder = 'DESC',
    } = query;

    const queryBuilder = this.complaintRepository
      .createQueryBuilder('complaint')
      .leftJoinAndSelect('complaint.submittedBy', 'submittedBy')
      .leftJoinAndSelect('complaint.department', 'department')
      .leftJoinAndSelect('complaint.assignedTo', 'assignedTo')
      .leftJoinAndSelect('complaint.attachments', 'attachments');

    // Role-based filtering
    if (userRole === UserRole.STUDENT) {
      queryBuilder.where('complaint.submittedById = :userId', { userId });
    } else if (userRole === UserRole.DEPARTMENT_OFFICER) {
      // Officers see complaints in their department or assigned to them
      queryBuilder.where(
        '(complaint.assignedToId = :userId OR complaint.departmentId IN (SELECT departmentId FROM users WHERE id = :userId))',
        { userId },
      );
    }
    // Admins see all

    // Filters
    if (status) {
      queryBuilder.andWhere('complaint.status = :status', { status });
    }
    if (priority) {
      queryBuilder.andWhere('complaint.priority = :priority', { priority });
    }
    if (departmentId) {
      queryBuilder.andWhere('complaint.departmentId = :departmentId', {
        departmentId,
      });
    }
    if (submittedById) {
      queryBuilder.andWhere('complaint.submittedById = :submittedById', {
        submittedById,
      });
    }
    if (assignedToId) {
      queryBuilder.andWhere('complaint.assignedToId = :assignedToId', {
        assignedToId,
      });
    }
    if (search) {
      queryBuilder.andWhere(
        '(complaint.title ILIKE :search OR complaint.description ILIKE :search)',
        { search: `%${search}%` },
      );
    }

    // Sorting
    const allowedSortFields = ['created_at', 'priority', 'status', 'updated_at'];
    const sortField = allowedSortFields.includes(sortBy) ? sortBy : 'created_at';
    queryBuilder.orderBy(`complaint.${sortField}`, sortOrder);

    // Pagination
    const skip = (page - 1) * limit;
    queryBuilder.skip(skip).take(limit);

    const [data, total] = await queryBuilder.getManyAndCount();

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string, userId?: string, userRole?: UserRole) {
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
        comments: { createdAt: 'ASC' as const },
        statusHistory: { changedAt: 'DESC' as const },
      },
    });

    if (!complaint) {
      throw new NotFoundException('Complaint not found');
    }

    // Filter internal comments for students
    if (userId && userRole === UserRole.STUDENT) {
      complaint.comments = complaint.comments.filter((c) => !c.isInternal);
    }

    return complaint;
  }

  async updateStatus(
    id: string,
    updateStatusDto: UpdateComplaintStatusDto,
    userId: string,
    userRole: UserRole,
  ) {
    const complaint = await this.complaintRepository.findOne({
      where: { id },
    });

    if (!complaint) {
      throw new NotFoundException('Complaint not found');
    }

    // Validate state transition
    if (!isValidStatusTransition(complaint.status, updateStatusDto.status)) {
      throw new UnprocessableEntityException(
        `Invalid status transition from ${complaint.status} to ${updateStatusDto.status}`,
      );
    }

    // Authorization check
    if (userRole === UserRole.STUDENT) {
      throw new ForbiddenException('Students cannot update complaint status');
    }

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const oldStatus = complaint.status;
      complaint.status = updateStatusDto.status;

      // Set resolved timestamp
      if (updateStatusDto.status === ComplaintStatus.RESOLVED && !complaint.resolvedAt) {
        complaint.resolvedAt = new Date();
      }

      // Clear overdue flag when resolved or closed
      if (
        [ComplaintStatus.RESOLVED, ComplaintStatus.CLOSED].includes(
          updateStatusDto.status,
        )
      ) {
        complaint.isOverdue = false;
      }

      await queryRunner.manager.save(complaint);

      // Create status history
      const history = this.historyRepository.create({
        complaintId: id,
        oldStatus,
        newStatus: updateStatusDto.status,
        changedById: userId,
        notes: updateStatusDto.notes,
      });

      await queryRunner.manager.save(history);

      await queryRunner.commitTransaction();

      return this.findOne(id);
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async assign(
    id: string,
    assignDto: AssignComplaintDto,
    userId: string,
    userRole: UserRole,
  ) {
    if (![UserRole.ADMIN, UserRole.DEPARTMENT_OFFICER].includes(userRole)) {
      throw new ForbiddenException('Only officers and admins can assign complaints');
    }

    const complaint = await this.complaintRepository.findOne({
      where: { id },
    });

    if (!complaint) {
      throw new NotFoundException('Complaint not found');
    }

    const officer = await this.userRepository.findOne({
      where: { id: assignDto.officerId },
    });

    if (!officer || officer.role !== UserRole.DEPARTMENT_OFFICER) {
      throw new BadRequestException('Invalid officer');
    }

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const oldStatus = complaint.status;
      complaint.assignedToId = assignDto.officerId;
      complaint.status = ComplaintStatus.ASSIGNED;

      await queryRunner.manager.save(complaint);

      // Create status history
      const history = this.historyRepository.create({
        complaintId: id,
        oldStatus,
        newStatus: ComplaintStatus.ASSIGNED,
        changedById: userId,
        notes: assignDto.notes || `Assigned to ${officer.name}`,
      });

      await queryRunner.manager.save(history);

      await queryRunner.commitTransaction();

      return this.findOne(id);
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async addComment(
    id: string,
    createCommentDto: CreateCommentDto,
    userId: string,
    userRole: UserRole,
  ) {
    const complaint = await this.complaintRepository.findOne({
      where: { id },
    });

    if (!complaint) {
      throw new NotFoundException('Complaint not found');
    }

    // Only officers can create internal comments
    if (createCommentDto.isInternal && userRole === UserRole.STUDENT) {
      throw new ForbiddenException('Students cannot create internal comments');
    }

    const comment = this.commentRepository.create({
      complaintId: id,
      userId,
      content: createCommentDto.content,
      isInternal: createCommentDto.isInternal || false,
    });

    await this.commentRepository.save(comment);

    return comment;
  }

  async getComments(id: string, userId: string, userRole: UserRole) {
    const complaint = await this.complaintRepository.findOne({
      where: { id },
    });

    if (!complaint) {
      throw new NotFoundException('Complaint not found');
    }

    const queryBuilder = this.commentRepository
      .createQueryBuilder('comment')
      .leftJoinAndSelect('comment.user', 'user')
      .where('comment.complaintId = :id', { id })
      .orderBy('comment.createdAt', 'ASC');

    // Hide internal comments from students
    if (userRole === UserRole.STUDENT) {
      queryBuilder.andWhere('comment.isInternal = :isInternal', {
        isInternal: false,
      });
    }

    return queryBuilder.getMany();
  }

  async submitFeedback(
    id: string,
    feedbackDto: SubmitFeedbackDto,
    userId: string,
  ) {
    const complaint = await this.complaintRepository.findOne({
      where: { id, submittedById: userId },
    });

    if (!complaint) {
      throw new NotFoundException('Complaint not found or not yours');
    }

    if (complaint.status !== ComplaintStatus.RESOLVED) {
      throw new BadRequestException(
        'Can only provide feedback for resolved complaints',
      );
    }

    complaint.studentRating = feedbackDto.rating;
    complaint.studentFeedback = feedbackDto.feedback || null;

    await this.complaintRepository.save(complaint);

    return complaint;
  }

  async reopen(id: string, reopenDto: ReopenComplaintDto, userId: string) {
    const complaint = await this.complaintRepository.findOne({
      where: { id, submittedById: userId },
    });

    if (!complaint) {
      throw new NotFoundException('Complaint not found or not yours');
    }

    if (
      ![ComplaintStatus.RESOLVED, ComplaintStatus.REJECTED].includes(
        complaint.status,
      )
    ) {
      throw new BadRequestException(
        'Can only reopen resolved or rejected complaints',
      );
    }

    if (complaint.reopenCount >= 1) {
      throw new BadRequestException('Complaint can only be reopened once');
    }

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const oldStatus = complaint.status;
      complaint.status = ComplaintStatus.REOPENED;
      complaint.reopenCount += 1;
      complaint.resolvedAt = null;

      await queryRunner.manager.save(complaint);

      // Create status history
      const history = this.historyRepository.create({
        complaintId: id,
        oldStatus,
        newStatus: ComplaintStatus.REOPENED,
        changedById: userId,
        notes: reopenDto.reason,
      });

      await queryRunner.manager.save(history);

      await queryRunner.commitTransaction();

      return this.findOne(id);
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async getOverdueComplaints(departmentId?: string) {
    const queryBuilder = this.complaintRepository
      .createQueryBuilder('complaint')
      .leftJoinAndSelect('complaint.submittedBy', 'submittedBy')
      .leftJoinAndSelect('complaint.department', 'department')
      .leftJoinAndSelect('complaint.assignedTo', 'assignedTo')
      .where('complaint.isOverdue = :isOverdue', { isOverdue: true })
      .andWhere('complaint.status NOT IN (:...statuses)', {
        statuses: [ComplaintStatus.RESOLVED, ComplaintStatus.CLOSED],
      });

    if (departmentId) {
      queryBuilder.andWhere('complaint.departmentId = :departmentId', {
        departmentId,
      });
    }

    return queryBuilder.getMany();
  }

  async uploadAttachments(
    id: string,
    files: Express.Multer.File[],
    userId: string,
  ) {
    const complaint = await this.complaintRepository.findOne({
      where: { id },
    });

    if (!complaint) {
      throw new NotFoundException('Complaint not found');
    }

    const attachments = files.map((file) =>
      this.attachmentRepository.create({
        fileName: file.originalname,
        filePath: file.path,
        fileType: file.mimetype,
        fileSize: file.size,
        complaintId: id,
      }),
    );

    await this.attachmentRepository.save(attachments);

    return attachments;
  }

  // For AI module to update predictions
  async updateAiPrediction(
    id: string,
    departmentId: string,
    confidence: number,
    predictedDepartment: string,
  ) {
    const complaint = await this.complaintRepository.findOne({
      where: { id },
    });

    if (!complaint) {
      throw new NotFoundException('Complaint not found');
    }

    // Only update if no manual department was set
    if (!complaint.departmentId) {
      complaint.departmentId = departmentId;
      complaint.predictedDepartment = predictedDepartment;
      complaint.aiConfidence = confidence;

      await this.complaintRepository.save(complaint);
    }

    return complaint;
  }
}
