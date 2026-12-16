import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MaintenanceRequest } from '../database/entities/maintenance-request.entity';
import { Facility } from '../database/entities/facility.entity';
import { User } from '../database/entities/user.entity';
import { Department } from '../database/entities/department.entity';
import {
  DepartmentCode,
  MaintenanceStatus,
  Priority,
  UserRole,
  ModerationStatus,
} from '../common/enums';
import { AuthUser } from '../common/types/auth-user';
import { NotificationsService } from '../notifications/notifications.service';

/** Allowed workflow moves for maintenance requests. */
const MAINTENANCE_TRANSITIONS: Record<MaintenanceStatus, MaintenanceStatus[]> = {
  [MaintenanceStatus.REPORTED]: [MaintenanceStatus.ASSIGNED, MaintenanceStatus.CANCELLED],
  [MaintenanceStatus.ASSIGNED]: [MaintenanceStatus.IN_PROGRESS, MaintenanceStatus.CANCELLED],
  [MaintenanceStatus.IN_PROGRESS]: [MaintenanceStatus.COMPLETED, MaintenanceStatus.ASSIGNED],
  [MaintenanceStatus.COMPLETED]: [],
  [MaintenanceStatus.CANCELLED]: [],
};
import {
  CreateMaintenanceDto,
  AssignMaintenanceDto,
  UpdateMaintenanceStatusDto,
  QueryMaintenanceDto,
} from './dto';
import { AiService } from '../ai/ai.service';

@Injectable()
export class MaintenanceService {
  constructor(
    @InjectRepository(MaintenanceRequest)
    private readonly maintenanceRepository: Repository<MaintenanceRequest>,
    @InjectRepository(Facility)
    private readonly facilityRepository: Repository<Facility>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Department)
    private readonly departmentRepository: Repository<Department>,
    private readonly aiService: AiService,
    private readonly notifications: NotificationsService,
  ) {}

  /** Only admins and officers of the Maintenance department run the workflow. */
  private async assertMaintenanceStaff(user: AuthUser) {
    if (user.role === UserRole.ADMIN) return;
    if (user.role === UserRole.DEPARTMENT_OFFICER && user.departmentId) {
      const dept = await this.departmentRepository.findOne({ where: { id: user.departmentId } });
      if (dept?.code === DepartmentCode.MAINTENANCE) return;
    }
    throw new ForbiddenException('Only the Maintenance department can manage maintenance requests');
  }

  async create(dto: CreateMaintenanceDto, requesterId: string, userRole: UserRole) {
    const facility = await this.facilityRepository.findOne({
      where: { id: dto.facilityId },
    });

    if (!facility) {
      throw new NotFoundException('Facility not found');
    }

    let moderationStatus = ModerationStatus.PENDING;
    let aiSpamScore: number | null = null;
    let aiReviewNote: string | null = null;
    let reviewedById: string | null = null;
    let reviewedAt: Date | null = null;

    if (userRole === UserRole.ADMIN) {
      moderationStatus = ModerationStatus.APPROVED;
      reviewedById = requesterId;
      reviewedAt = new Date();
      aiReviewNote = 'Auto-approved (admin)';
    } else {
      // AI decides: clean submissions go live now, suspicious ones wait in Spam.
      const ai = await this.aiService.autoModerate(dto.title, dto.description);
      aiSpamScore = ai.aiSpamScore;
      aiReviewNote = ai.aiReviewNote;
      moderationStatus = ai.moderationStatus;
      reviewedAt = ai.reviewedAt;
    }

    const request = this.maintenanceRepository.create({
      title: dto.title,
      description: dto.description,
      facilityId: dto.facilityId,
      priority: dto.priority ?? Priority.MEDIUM,
      status: MaintenanceStatus.REPORTED,
      requesterId,
      moderationStatus,
      aiSpamScore,
      aiReviewNote,
      reviewedById,
      reviewedAt,
    });

    await this.maintenanceRepository.save(request);

    if (moderationStatus !== ModerationStatus.SPAM) {
      await this.notifications.notifyDepartmentByCode(DepartmentCode.MAINTENANCE, {
        title: 'New maintenance request',
        message: `"${dto.title}" at ${facility.name} (${(dto.priority ?? Priority.MEDIUM).toLowerCase()} priority).`,
        type: 'ACTION',
        relatedEntityType: 'MaintenanceRequest',
        relatedEntityId: request.id,
      });
    }
    return this.findOne(request.id);
  }

  async findAll(query: QueryMaintenanceDto, userId: string, userRole: UserRole) {
    const {
      page = 1,
      limit = 10,
      status,
      priority,
      facilityId,
      assignedToId,
      sortBy = 'createdAt',
      sortOrder = 'DESC',
    } = query;

    const qb = this.maintenanceRepository
      .createQueryBuilder('request')
      .leftJoinAndSelect('request.facility', 'facility')
      .leftJoinAndSelect('request.requester', 'requester')
      .leftJoinAndSelect('request.assignedTo', 'assignedTo');

    if (userRole === UserRole.ADMIN) {
      // admin sees all statuses including moderation
    } else if (userRole === UserRole.DEPARTMENT_OFFICER) {
      // officers work approved requests (+ their own submissions)
      qb.andWhere('(request.moderationStatus = :approved OR request.requesterId = :userId)', {
        approved: ModerationStatus.APPROVED,
        userId,
      });
    } else {
      // students/faculty: own requests (any moderation) OR public APPROVED
      qb.andWhere('(request.requesterId = :userId OR request.moderationStatus = :approved)', {
        userId,
        approved: ModerationStatus.APPROVED,
      });
    }

    if (status) {
      qb.andWhere('request.status = :status', { status });
    }

    if (priority) {
      qb.andWhere('request.priority = :priority', { priority });
    }

    if (facilityId) {
      qb.andWhere('request.facilityId = :facilityId', { facilityId });
    }

    if (assignedToId) {
      qb.andWhere('request.assignedToId = :assignedToId', { assignedToId });
    }

    const allowedSort = ['createdAt', 'priority', 'status', 'title'];
    const sortField = allowedSort.includes(sortBy) ? sortBy : 'createdAt';
    qb.orderBy(`request.${sortField}`, sortOrder === 'ASC' ? 'ASC' : 'DESC');

    const [data, total] = await qb
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  async findOne(id: string, user?: AuthUser) {
    const request = await this.maintenanceRepository.findOne({
      where: { id },
      relations: { facility: true, requester: true, assignedTo: true },
    });

    if (!request) {
      throw new NotFoundException('Maintenance request not found');
    }

    // Unmoderated / spam requests are only visible to their author and staff.
    if (
      user &&
      user.role !== UserRole.ADMIN &&
      user.role !== UserRole.DEPARTMENT_OFFICER &&
      request.requesterId !== user.id &&
      request.moderationStatus !== ModerationStatus.APPROVED
    ) {
      throw new NotFoundException('Maintenance request not found');
    }

    return request;
  }

  async assign(id: string, dto: AssignMaintenanceDto, user: AuthUser) {
    await this.assertMaintenanceStaff(user);
    const request = await this.findOne(id);

    if (
      ![
        MaintenanceStatus.REPORTED,
        MaintenanceStatus.ASSIGNED,
        MaintenanceStatus.IN_PROGRESS,
      ].includes(request.status)
    ) {
      throw new UnprocessableEntityException(
        `A ${request.status.toLowerCase()} request cannot be assigned`,
      );
    }

    if (request.moderationStatus !== ModerationStatus.APPROVED) {
      throw new BadRequestException('Only approved maintenance requests can be assigned');
    }

    const assignee = await this.userRepository.findOne({
      where: { id: dto.assignedToId },
    });

    if (
      !assignee ||
      !assignee.isActive ||
      ![UserRole.DEPARTMENT_OFFICER, UserRole.ADMIN].includes(assignee.role)
    ) {
      throw new BadRequestException('Assignee must be an active staff member');
    }

    request.assignedToId = dto.assignedToId;
    if (request.status === MaintenanceStatus.REPORTED) {
      request.status = MaintenanceStatus.ASSIGNED;
    }

    await this.maintenanceRepository.save(request);

    await this.notifications.notifyUser(assignee.id, {
      title: 'Maintenance job assigned',
      message: `"${request.title}" at ${request.facility?.name ?? 'campus'} is assigned to you.`,
      type: 'ACTION',
      relatedEntityType: 'MaintenanceRequest',
      relatedEntityId: id,
    });
    await this.notifications.notifyUser(request.requesterId, {
      title: 'Maintenance request assigned',
      message: `${assignee.name} will handle "${request.title}".`,
      type: 'INFO',
      relatedEntityType: 'MaintenanceRequest',
      relatedEntityId: id,
    });
    return this.findOne(request.id);
  }

  async updateStatus(id: string, dto: UpdateMaintenanceStatusDto, user: AuthUser) {
    await this.assertMaintenanceStaff(user);
    const request = await this.findOne(id);

    if (!MAINTENANCE_TRANSITIONS[request.status].includes(dto.status)) {
      throw new UnprocessableEntityException(
        `Cannot change status from ${request.status} to ${dto.status}`,
      );
    }
    if (dto.status === MaintenanceStatus.ASSIGNED && !request.assignedToId) {
      throw new BadRequestException('Assign a staff member first');
    }

    const previous = request.status;
    request.status = dto.status;

    if (dto.status === MaintenanceStatus.COMPLETED) {
      request.completedAt = new Date();
    }

    await this.maintenanceRepository.save(request);

    await this.notifications.notifyUser(request.requesterId, {
      title: `Maintenance ${dto.status.replace('_', ' ').toLowerCase()}`,
      message: `"${request.title}" moved from ${previous.replace('_', ' ').toLowerCase()} to ${dto.status.replace('_', ' ').toLowerCase()}.${dto.notes ? ` Note: ${dto.notes}` : ''}`,
      type: dto.status === MaintenanceStatus.COMPLETED ? 'SUCCESS' : 'INFO',
      relatedEntityType: 'MaintenanceRequest',
      relatedEntityId: id,
    });
    return this.findOne(request.id);
  }
}
