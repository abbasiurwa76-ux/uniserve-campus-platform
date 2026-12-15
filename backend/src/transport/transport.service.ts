import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TransportRequest } from '../database/entities/transport-request.entity';
import { Department } from '../database/entities/department.entity';
import {
  DepartmentCode,
  TRANSPORT_STATUS_TRANSITIONS,
  TransportStatus,
  UserRole,
  VEHICLE_CAPACITY,
} from '../common/enums';
import { AuthUser } from '../common/types/auth-user';
import { NotificationsService } from '../notifications/notifications.service';
import {
  ApproveTransportDto,
  CreateTransportRequestDto,
  QueryTransportDto,
  RejectTransportDto,
} from './dto';

const MIN_NOTICE_HOURS = 24;
const MAX_ADVANCE_DAYS = 90;
const MAX_TRIP_HOURS = 72;

/**
 * Transportation requests. Any user can request a vehicle; the Transport
 * department (and admins) approve with a vehicle + driver, reject, or mark the
 * trip completed. Requesters can cancel until departure.
 */
@Injectable()
export class TransportService {
  constructor(
    @InjectRepository(TransportRequest)
    private readonly requestRepository: Repository<TransportRequest>,
    @InjectRepository(Department)
    private readonly departmentRepository: Repository<Department>,
    private readonly notifications: NotificationsService,
  ) {}

  async create(dto: CreateTransportRequestDto, user: AuthUser) {
    const departure = new Date(dto.departureTime);
    const returnTime = dto.returnTime ? new Date(dto.returnTime) : null;
    const now = Date.now();

    if (departure.getTime() < now + MIN_NOTICE_HOURS * 3_600_000) {
      throw new BadRequestException(`Requests need at least ${MIN_NOTICE_HOURS} hours notice`);
    }
    if (departure.getTime() > now + MAX_ADVANCE_DAYS * 86_400_000) {
      throw new BadRequestException(`Requests can be made at most ${MAX_ADVANCE_DAYS} days ahead`);
    }
    if (returnTime) {
      if (returnTime <= departure) {
        throw new BadRequestException('Return time must be after departure time');
      }
      if (returnTime.getTime() - departure.getTime() > MAX_TRIP_HOURS * 3_600_000) {
        throw new BadRequestException(`A trip cannot be longer than ${MAX_TRIP_HOURS} hours`);
      }
    }
    if (dto.passengers > VEHICLE_CAPACITY[dto.vehicleType]) {
      throw new BadRequestException(
        `A ${dto.vehicleType.toLowerCase()} carries at most ${VEHICLE_CAPACITY[dto.vehicleType]} passengers`,
      );
    }
    if (dto.pickupLocation.toLowerCase() === dto.destination.toLowerCase()) {
      throw new BadRequestException('Pickup location and destination must be different');
    }

    const request = await this.requestRepository.save(
      this.requestRepository.create({
        ...dto,
        departureTime: departure,
        returnTime,
        requesterId: user.id,
        status: TransportStatus.PENDING,
      }),
    );

    await this.notifications.notifyDepartmentByCode(DepartmentCode.TRANSPORT, {
      title: 'New transport request',
      message: `${user.name} needs a ${dto.vehicleType.toLowerCase()} for ${dto.passengers} to ${dto.destination} on ${departure.toLocaleString('en-GB')}.`,
      type: 'ACTION',
      relatedEntityType: 'TransportRequest',
      relatedEntityId: request.id,
    });

    return this.findOne(request.id, user);
  }

  async findAll(query: QueryTransportDto, user: AuthUser) {
    const { page = 1, limit = 10, status, when } = query;
    const manager = await this.isTransportManager(user);

    const qb = this.requestRepository
      .createQueryBuilder('req')
      .leftJoinAndSelect('req.requester', 'requester')
      .leftJoinAndSelect('req.handledBy', 'handledBy');

    if (!manager) qb.andWhere('req.requesterId = :uid', { uid: user.id });
    if (status) qb.andWhere('req.status = :status', { status });
    if (when === 'upcoming') qb.andWhere('req.departureTime >= now()');
    if (when === 'past') qb.andWhere('req.departureTime < now()');

    qb.orderBy('req.departureTime', when === 'past' ? 'DESC' : 'ASC');

    const [data, total] = await qb
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      data: data.map((r) => this.present(r)),
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) || 1, isManager: manager },
    };
  }

  async findOne(id: string, user: AuthUser) {
    const request = await this.requestRepository.findOne({
      where: { id },
      relations: { requester: true, handledBy: true },
    });
    if (!request) throw new NotFoundException('Transport request not found');
    if (request.requesterId !== user.id && !(await this.isTransportManager(user))) {
      throw new NotFoundException('Transport request not found');
    }
    return this.present(request);
  }

  async approve(id: string, dto: ApproveTransportDto, user: AuthUser) {
    const request = await this.getForManager(id, user);
    this.assertTransition(request, TransportStatus.APPROVED);
    if (request.departureTime < new Date()) {
      throw new BadRequestException('This trip has already departed');
    }

    // A vehicle cannot be on two approved trips at overlapping times.
    const end = request.returnTime ?? new Date(request.departureTime.getTime() + 4 * 3_600_000);
    const clash = await this.requestRepository
      .createQueryBuilder('r')
      .where('r.id != :id', { id })
      .andWhere('r.status = :approved', { approved: TransportStatus.APPROVED })
      .andWhere('UPPER(r.vehicleNumber) = UPPER(:vn)', { vn: dto.vehicleNumber })
      .andWhere(
        "r.departureTime < :end AND COALESCE(r.returnTime, r.departureTime + interval '4 hours') > :start",
        { start: request.departureTime, end },
      )
      .getOne();
    if (clash) {
      throw new BadRequestException(
        `Vehicle ${dto.vehicleNumber} is already booked for an overlapping trip`,
      );
    }

    Object.assign(request, {
      status: TransportStatus.APPROVED,
      vehicleNumber: dto.vehicleNumber.toUpperCase(),
      driverName: dto.driverName,
      driverPhone: dto.driverPhone,
      officerNotes: dto.notes ?? null,
      handledById: user.id,
    });
    await this.requestRepository.save(request);

    await this.notifications.notifyUser(request.requesterId, {
      title: 'Transport approved',
      message: `Your trip to ${request.destination} is confirmed: vehicle ${request.vehicleNumber}, driver ${dto.driverName} (${dto.driverPhone}).`,
      type: 'SUCCESS',
      relatedEntityType: 'TransportRequest',
      relatedEntityId: id,
    });
    return this.findOne(id, user);
  }

  async reject(id: string, dto: RejectTransportDto, user: AuthUser) {
    const request = await this.getForManager(id, user);
    this.assertTransition(request, TransportStatus.REJECTED);

    request.status = TransportStatus.REJECTED;
    request.officerNotes = dto.reason;
    request.handledById = user.id;
    await this.requestRepository.save(request);

    await this.notifications.notifyUser(request.requesterId, {
      title: 'Transport request rejected',
      message: `Your trip to ${request.destination} was rejected: ${dto.reason}`,
      type: 'WARNING',
      relatedEntityType: 'TransportRequest',
      relatedEntityId: id,
    });
    return this.findOne(id, user);
  }

  async complete(id: string, user: AuthUser) {
    const request = await this.getForManager(id, user);
    this.assertTransition(request, TransportStatus.COMPLETED);
    if (request.departureTime > new Date()) {
      throw new BadRequestException('A trip can only be completed after departure');
    }
    request.status = TransportStatus.COMPLETED;
    request.handledById = user.id;
    await this.requestRepository.save(request);
    return this.findOne(id, user);
  }

  async cancel(id: string, user: AuthUser) {
    const request = await this.requestRepository.findOne({ where: { id } });
    if (!request) throw new NotFoundException('Transport request not found');

    const manager = await this.isTransportManager(user);
    if (request.requesterId !== user.id && !manager) {
      throw new NotFoundException('Transport request not found');
    }
    this.assertTransition(request, TransportStatus.CANCELLED);
    if (request.departureTime < new Date()) {
      throw new BadRequestException('A trip cannot be cancelled after departure');
    }

    request.status = TransportStatus.CANCELLED;
    await this.requestRepository.save(request);

    if (request.requesterId === user.id) {
      await this.notifications.notifyDepartmentByCode(DepartmentCode.TRANSPORT, {
        title: 'Transport request cancelled',
        message: `${user.name} cancelled the trip to ${request.destination}.`,
        type: 'INFO',
        relatedEntityType: 'TransportRequest',
        relatedEntityId: id,
      });
    } else {
      await this.notifications.notifyUser(request.requesterId, {
        title: 'Transport cancelled',
        message: `Your trip to ${request.destination} was cancelled by the Transport office.`,
        type: 'WARNING',
        relatedEntityType: 'TransportRequest',
        relatedEntityId: id,
      });
    }
    return this.findOne(id, user);
  }

  // ------------------------------------------------------------ helpers

  /** Admins and officers of the Transport department manage the fleet. */
  private async isTransportManager(user: AuthUser) {
    if (user.role === UserRole.ADMIN) return true;
    if (user.role !== UserRole.DEPARTMENT_OFFICER || !user.departmentId) return false;
    const dept = await this.departmentRepository.findOne({ where: { id: user.departmentId } });
    return dept?.code === DepartmentCode.TRANSPORT;
  }

  private async getForManager(id: string, user: AuthUser) {
    if (!(await this.isTransportManager(user))) {
      throw new ForbiddenException('Only the Transport department can manage requests');
    }
    const request = await this.requestRepository.findOne({ where: { id } });
    if (!request) throw new NotFoundException('Transport request not found');
    return request;
  }

  private assertTransition(request: TransportRequest, next: TransportStatus) {
    if (!TRANSPORT_STATUS_TRANSITIONS[request.status].includes(next)) {
      throw new UnprocessableEntityException(
        `Cannot change a ${request.status.toLowerCase()} request to ${next.toLowerCase()}`,
      );
    }
  }

  private present(r: TransportRequest) {
    return {
      ...r,
      requester: r.requester
        ? {
            id: r.requester.id,
            name: r.requester.name,
            email: r.requester.email,
            role: r.requester.role,
          }
        : null,
      handledBy: r.handledBy ? { id: r.handledBy.id, name: r.handledBy.name } : null,
    };
  }
}
