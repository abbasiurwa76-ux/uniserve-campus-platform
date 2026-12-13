import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MaintenanceRequest } from '../database/entities/maintenance-request.entity';
import { Facility } from '../database/entities/facility.entity';
import { User } from '../database/entities/user.entity';
import { MaintenanceStatus, Priority, UserRole } from '../common/enums';
import {
  CreateMaintenanceDto,
  AssignMaintenanceDto,
  UpdateMaintenanceStatusDto,
  QueryMaintenanceDto,
} from './dto';

@Injectable()
export class MaintenanceService {
  constructor(
    @InjectRepository(MaintenanceRequest)
    private readonly maintenanceRepository: Repository<MaintenanceRequest>,
    @InjectRepository(Facility)
    private readonly facilityRepository: Repository<Facility>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async create(dto: CreateMaintenanceDto, requesterId: string) {
    const facility = await this.facilityRepository.findOne({
      where: { id: dto.facilityId },
    });

    if (!facility) {
      throw new NotFoundException('Facility not found');
    }

    const request = this.maintenanceRepository.create({
      title: dto.title,
      description: dto.description,
      facilityId: dto.facilityId,
      priority: dto.priority ?? Priority.MEDIUM,
      status: MaintenanceStatus.REPORTED,
      requesterId,
    });

    await this.maintenanceRepository.save(request);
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

    // Students/faculty see their own; officers/admins see all
    if (
      userRole !== UserRole.ADMIN &&
      userRole !== UserRole.DEPARTMENT_OFFICER
    ) {
      qb.andWhere('request.requesterId = :userId', { userId });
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

  async findOne(id: string) {
    const request = await this.maintenanceRepository.findOne({
      where: { id },
      relations: { facility: true, requester: true, assignedTo: true },
    });

    if (!request) {
      throw new NotFoundException('Maintenance request not found');
    }

    return request;
  }

  async assign(id: string, dto: AssignMaintenanceDto) {
    const request = await this.findOne(id);

    const assignee = await this.userRepository.findOne({
      where: { id: dto.assignedToId },
    });

    if (!assignee) {
      throw new NotFoundException('Assignee not found');
    }

    request.assignedToId = dto.assignedToId;
    if (request.status === MaintenanceStatus.REPORTED) {
      request.status = MaintenanceStatus.ASSIGNED;
    }

    await this.maintenanceRepository.save(request);
    return this.findOne(request.id);
  }

  async updateStatus(id: string, dto: UpdateMaintenanceStatusDto) {
    const request = await this.findOne(id);

    if (
      dto.status === MaintenanceStatus.COMPLETED &&
      request.status === MaintenanceStatus.CANCELLED
    ) {
      throw new BadRequestException('Cannot complete a cancelled request');
    }

    request.status = dto.status;

    if (dto.status === MaintenanceStatus.COMPLETED) {
      request.completedAt = new Date();
    }

    await this.maintenanceRepository.save(request);
    return this.findOne(request.id);
  }
}
