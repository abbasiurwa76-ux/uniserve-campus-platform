import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, In } from 'typeorm';
import { randomBytes } from 'crypto';
import { CampusEvent } from '../database/entities/campus-event.entity';
import { EventRegistration } from '../database/entities/event-registration.entity';
import {
  EventStatus,
  EventRegistrationStatus,
  UserRole,
  ModerationStatus,
  VenueType,
} from '../common/enums';
import { CreateEventDto, UpdateEventDto, QueryEventsDto } from './dto';
import { AiService } from '../ai/ai.service';

@Injectable()
export class EventsService {
  constructor(
    @InjectRepository(CampusEvent)
    private readonly eventRepository: Repository<CampusEvent>,
    @InjectRepository(EventRegistration)
    private readonly registrationRepository: Repository<EventRegistration>,
    private readonly dataSource: DataSource,
    private readonly aiService: AiService,
  ) {}

  async create(dto: CreateEventDto, userId: string, userRole: UserRole) {
    const start = new Date(dto.startTime);
    const end = new Date(dto.endTime);

    if (start >= end) {
      throw new BadRequestException('End time must be after start time');
    }

    let moderationStatus = ModerationStatus.PENDING;
    let aiSpamScore: number | null = null;
    let aiReviewNote: string | null = null;
    let reviewedById: string | null = null;
    let reviewedAt: Date | null = null;

    if (userRole === UserRole.ADMIN) {
      moderationStatus = ModerationStatus.APPROVED;
      reviewedById = userId;
      reviewedAt = new Date();
      aiReviewNote = 'Auto-approved (admin)';
    } else {
      const review = await this.aiService.reviewContent(
        dto.title,
        dto.description,
      );
      aiSpamScore = review.score;
      aiReviewNote = review.note;
      moderationStatus =
        review.decision === 'SPAM'
          ? ModerationStatus.SPAM
          : ModerationStatus.AI_APPROVED;
    }

    const event = this.eventRepository.create({
      title: dto.title,
      description: dto.description,
      location: dto.location,
      city: dto.city ?? 'Islamabad',
      venueType: dto.venueType ?? VenueType.UNIVERSITY,
      startTime: start,
      endTime: end,
      capacity: dto.capacity,
      status: dto.status ?? EventStatus.UPCOMING,
      createdById: userId,
      moderationStatus,
      aiSpamScore,
      aiReviewNote,
      reviewedById,
      reviewedAt,
    });

    await this.eventRepository.save(event);
    return this.findOne(event.id, userId, userRole);
  }

  async findAll(
    query: QueryEventsDto,
    userId?: string,
    userRole?: UserRole,
  ) {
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

    if (userRole === UserRole.ADMIN) {
      // all
    } else if (userId) {
      qb.andWhere(
        '(event.moderationStatus = :approved OR event.createdById = :userId)',
        { approved: ModerationStatus.APPROVED, userId },
      );
    } else {
      qb.andWhere('event.moderationStatus = :approved', {
        approved: ModerationStatus.APPROVED,
      });
    }

    if (status) {
      qb.andWhere('event.status = :status', { status });
    }

    if (search) {
      qb.andWhere(
        '(event.title ILIKE :search OR event.description ILIKE :search OR event.location ILIKE :search OR event.city ILIKE :search)',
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

  async findOne(id: string, userId?: string, userRole?: UserRole) {
    const event = await this.eventRepository.findOne({
      where: { id },
      relations: { createdBy: true },
    });

    if (!event) {
      throw new NotFoundException('Event not found');
    }

    if (
      event.moderationStatus !== ModerationStatus.APPROVED &&
      userRole !== UserRole.ADMIN &&
      event.createdById !== userId
    ) {
      throw new ForbiddenException('Event is not publicly available yet');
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
    if (dto.city !== undefined) event.city = dto.city;
    if (dto.venueType !== undefined) event.venueType = dto.venueType;
    if (dto.capacity !== undefined) event.capacity = dto.capacity;
    if (dto.status !== undefined) event.status = dto.status;

    await this.eventRepository.save(event);
    return this.findOne(event.id, userId, userRole);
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

    if (event.moderationStatus !== ModerationStatus.APPROVED) {
      throw new BadRequestException(
        'Cannot register for an event that is not approved',
      );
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
        if (!existing.barcode) {
          existing.barcode = this.generateBarcode();
        }
        registration = await queryRunner.manager.save(existing);
      } else {
        registration = queryRunner.manager.create(EventRegistration, {
          eventId,
          userId,
          status,
          barcode: this.generateBarcode(),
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
        if (!nextWaitlisted.barcode) {
          nextWaitlisted.barcode = this.generateBarcode();
        }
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

    if (event.createdById !== userId && userRole !== UserRole.ADMIN) {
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

  async getTicket(
    eventId: string,
    regId: string,
    userId: string,
    userRole: UserRole,
  ) {
    const registration = await this.registrationRepository.findOne({
      where: { id: regId, eventId },
      relations: { user: true, event: true },
    });

    if (!registration) {
      throw new NotFoundException('Registration not found');
    }

    if (
      registration.userId !== userId &&
      userRole !== UserRole.ADMIN
    ) {
      throw new ForbiddenException(
        'Only the registration owner or an admin can view the ticket',
      );
    }

    if (!registration.barcode) {
      registration.barcode = this.generateBarcode();
      await this.registrationRepository.save(registration);
    }

    return {
      id: registration.id,
      eventId: registration.eventId,
      userId: registration.userId,
      status: registration.status,
      barcode: registration.barcode,
      createdAt: registration.createdAt,
      event: registration.event
        ? {
            id: registration.event.id,
            title: registration.event.title,
            location: registration.event.location,
            city: registration.event.city,
            venueType: registration.event.venueType,
            startTime: registration.event.startTime,
            endTime: registration.event.endTime,
          }
        : undefined,
      user: registration.user
        ? {
            id: registration.user.id,
            name: registration.user.name,
            email: registration.user.email,
          }
        : undefined,
    };
  }

  async getMyRegistrations(userId: string) {
    return this.registrationRepository.find({
      where: { userId },
      relations: { event: true },
      order: { createdAt: 'DESC' },
    });
  }

  private generateBarcode(): string {
    const short = randomBytes(4).toString('hex').toUpperCase();
    return `US-EVT-${short}`;
  }

  private assertCanManage(
    event: CampusEvent,
    userId: string,
    userRole: UserRole,
  ) {
    if (event.createdById !== userId && userRole !== UserRole.ADMIN) {
      throw new ForbiddenException(
        'Only the organizer or an admin can manage this event',
      );
    }
  }
}
