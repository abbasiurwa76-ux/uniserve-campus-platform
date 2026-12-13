import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, In } from 'typeorm';
import { CampusEvent } from '../database/entities/campus-event.entity';
import { EventRegistration } from '../database/entities/event-registration.entity';
import {
  EventStatus,
  EventRegistrationStatus,
  UserRole,
} from '../common/enums';
import { CreateEventDto, UpdateEventDto, QueryEventsDto } from './dto';

@Injectable()
export class EventsService {
  constructor(
    @InjectRepository(CampusEvent)
    private readonly eventRepository: Repository<CampusEvent>,
    @InjectRepository(EventRegistration)
    private readonly registrationRepository: Repository<EventRegistration>,
    private readonly dataSource: DataSource,
  ) {}

  async create(dto: CreateEventDto, userId: string) {
    const start = new Date(dto.startTime);
    const end = new Date(dto.endTime);

    if (start >= end) {
      throw new BadRequestException('End time must be after start time');
    }

    const event = this.eventRepository.create({
      title: dto.title,
      description: dto.description,
      location: dto.location,
      startTime: start,
      endTime: end,
      capacity: dto.capacity,
      status: dto.status ?? EventStatus.UPCOMING,
      createdById: userId,
    });

    await this.eventRepository.save(event);
    return this.findOne(event.id);
  }

  async findAll(query: QueryEventsDto) {
    const {
      page = 1,
      limit = 10,
      status,
      search,
      sortBy = 'startTime',
      sortOrder = 'ASC',
    } = query;

    const qb = this.eventRepository
      .createQueryBuilder('event')
      .leftJoinAndSelect('event.createdBy', 'createdBy');

    if (status) {
      qb.andWhere('event.status = :status', { status });
    }

    if (search) {
      qb.andWhere(
        '(event.title ILIKE :search OR event.description ILIKE :search OR event.location ILIKE :search)',
        { search: `%${search}%` },
      );
    }

    const allowedSort = ['startTime', 'createdAt', 'title', 'capacity'];
    const sortField = allowedSort.includes(sortBy) ? sortBy : 'startTime';
    qb.orderBy(`event.${sortField}`, sortOrder === 'DESC' ? 'DESC' : 'ASC');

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
    const event = await this.eventRepository.findOne({
      where: { id },
      relations: { createdBy: true },
    });

    if (!event) {
      throw new NotFoundException('Event not found');
    }

    const registrationCount = await this.registrationRepository.count({
      where: {
        eventId: id,
        status: In([
          EventRegistrationStatus.REGISTERED,
          EventRegistrationStatus.WAITLISTED,
        ]),
      },
    });

    return { ...event, registrationCount };
  }

  async update(
    id: string,
    dto: UpdateEventDto,
    userId: string,
    userRole: UserRole,
  ) {
    const event = await this.eventRepository.findOne({ where: { id } });
    if (!event) {
      throw new NotFoundException('Event not found');
    }

    this.assertCanManage(event, userId, userRole);

    if (dto.startTime || dto.endTime) {
      const start = new Date(dto.startTime ?? event.startTime);
      const end = new Date(dto.endTime ?? event.endTime);
      if (start >= end) {
        throw new BadRequestException('End time must be after start time');
      }
      event.startTime = start;
      event.endTime = end;
    }

    if (dto.title !== undefined) event.title = dto.title;
    if (dto.description !== undefined) event.description = dto.description;
    if (dto.location !== undefined) event.location = dto.location;
    if (dto.capacity !== undefined) event.capacity = dto.capacity;
    if (dto.status !== undefined) event.status = dto.status;

    await this.eventRepository.save(event);
    return this.findOne(event.id);
  }

  async cancel(id: string, userId: string, userRole: UserRole) {
    return this.update(
      id,
      { status: EventStatus.CANCELLED },
      userId,
      userRole,
    );
  }

  async remove(id: string, userId: string, userRole: UserRole) {
    const event = await this.eventRepository.findOne({ where: { id } });
    if (!event) {
      throw new NotFoundException('Event not found');
    }

    this.assertCanManage(event, userId, userRole);
    await this.eventRepository.remove(event);
    return { message: 'Event deleted successfully' };
  }

  async register(eventId: string, userId: string) {
    const event = await this.eventRepository.findOne({
      where: { id: eventId },
    });

    if (!event) {
      throw new NotFoundException('Event not found');
    }

    if (
      event.status === EventStatus.CANCELLED ||
      event.status === EventStatus.COMPLETED
    ) {
      throw new BadRequestException(
        'Cannot register for a cancelled or completed event',
      );
    }

    const existing = await this.registrationRepository.findOne({
      where: { eventId, userId },
    });

    if (
      existing &&
      existing.status !== EventRegistrationStatus.CANCELLED
    ) {
      throw new ConflictException('Already registered for this event');
    }

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const activeCount = await queryRunner.manager.count(EventRegistration, {
        where: {
          eventId,
          status: EventRegistrationStatus.REGISTERED,
        },
      });

      const status =
        activeCount >= event.capacity
          ? EventRegistrationStatus.WAITLISTED
          : EventRegistrationStatus.REGISTERED;

      let registration: EventRegistration;

      if (existing) {
        existing.status = status;
        registration = await queryRunner.manager.save(existing);
      } else {
        registration = queryRunner.manager.create(EventRegistration, {
          eventId,
          userId,
          status,
        });
        registration = await queryRunner.manager.save(registration);
      }

      await queryRunner.commitTransaction();
      return registration;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async cancelRegistration(eventId: string, userId: string) {
    const registration = await this.registrationRepository.findOne({
      where: { eventId, userId },
    });

    if (!registration) {
      throw new NotFoundException('Registration not found');
    }

    if (registration.status === EventRegistrationStatus.CANCELLED) {
      throw new BadRequestException('Registration is already cancelled');
    }

    const wasRegistered =
      registration.status === EventRegistrationStatus.REGISTERED;
    registration.status = EventRegistrationStatus.CANCELLED;
    await this.registrationRepository.save(registration);

    // Promote earliest waitlisted user if a registered seat opened
    if (wasRegistered) {
      const nextWaitlisted = await this.registrationRepository.findOne({
        where: {
          eventId,
          status: EventRegistrationStatus.WAITLISTED,
        },
        order: { createdAt: 'ASC' },
      });

      if (nextWaitlisted) {
        nextWaitlisted.status = EventRegistrationStatus.REGISTERED;
        await this.registrationRepository.save(nextWaitlisted);
      }
    }

    return { message: 'Registration cancelled successfully' };
  }

  async getRegistrations(
    eventId: string,
    userId: string,
    userRole: UserRole,
  ) {
    const event = await this.eventRepository.findOne({
      where: { id: eventId },
    });

    if (!event) {
      throw new NotFoundException('Event not found');
    }

    if (
      event.createdById !== userId &&
      userRole !== UserRole.ADMIN
    ) {
      throw new ForbiddenException(
        'Only the organizer or an admin can view registrations',
      );
    }

    return this.registrationRepository.find({
      where: { eventId },
      relations: { user: true },
      order: { createdAt: 'ASC' },
    });
  }

  async getMyRegistrations(userId: string) {
    return this.registrationRepository.find({
      where: { userId },
      relations: { event: true },
      order: { createdAt: 'DESC' },
    });
  }

  private assertCanManage(
    event: CampusEvent,
    userId: string,
    userRole: UserRole,
  ) {
    if (
      event.createdById !== userId &&
      userRole !== UserRole.ADMIN
    ) {
      throw new ForbiddenException(
        'Only the organizer or an admin can manage this event',
      );
    }
  }
}
