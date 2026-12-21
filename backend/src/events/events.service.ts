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
import PDFDocument from 'pdfkit';
import { CampusEvent } from '../database/entities/campus-event.entity';
import { EventRegistration } from '../database/entities/event-registration.entity';
import {
  EventStatus,
  EventRegistrationStatus,
  PaymentStatus,
  UserRole,
  ModerationStatus,
  VenueType,
} from '../common/enums';
import {
  CreateEventDto,
  UpdateEventDto,
  QueryEventsDto,
  PayEventDto,
  RegisterEventDto,
} from './dto';
import { NotificationsService } from '../notifications/notifications.service';
import { AiService } from '../ai/ai.service';

const SEAT_HOLDING_STATUSES = [
  EventRegistrationStatus.REGISTERED,
  EventRegistrationStatus.PAYMENT_PENDING,
  EventRegistrationStatus.AWAITING_APPROVAL,
];

@Injectable()
export class EventsService {
  constructor(
    @InjectRepository(CampusEvent)
    private readonly eventRepository: Repository<CampusEvent>,
    @InjectRepository(EventRegistration)
    private readonly registrationRepository: Repository<EventRegistration>,
    private readonly dataSource: DataSource,
    private readonly aiService: AiService,
    private readonly notifications: NotificationsService,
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
      // AI decides: clean submissions go live now, suspicious ones wait in Spam.
      const ai = await this.aiService.autoModerate(dto.title, dto.description);
      aiSpamScore = ai.aiSpamScore;
      aiReviewNote = ai.aiReviewNote;
      moderationStatus = ai.moderationStatus;
      reviewedAt = ai.reviewedAt;
    }

    const isPaid =
      userRole === UserRole.ADMIN ? Boolean(dto.isPaid) || Number(dto.feeAmount ?? 0) > 0 : false;
    const feeAmount = userRole === UserRole.ADMIN ? Number(dto.feeAmount ?? 0) : 0;
    const raastMerchantId =
      userRole === UserRole.ADMIN
        ? dto.raastMerchantId?.trim() || (isPaid ? 'UNISERVE-RAAST-001' : null)
        : null;

    const event = this.eventRepository.create({
      title: dto.title,
      description: dto.description,
      location: dto.location,
      city: dto.city ?? 'Islamabad',
      venueType: dto.venueType ?? VenueType.UNIVERSITY,
      startTime: start,
      endTime: end,
      capacity: dto.capacity,
      posterUrl: dto.posterUrl || null,
      externalLink: dto.externalLink || null,
      isPaid: isPaid && feeAmount > 0,
      feeAmount: isPaid ? feeAmount : 0,
      raastMerchantId: isPaid && feeAmount > 0 ? raastMerchantId : null,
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

  async findAll(query: QueryEventsDto, userId?: string, userRole?: UserRole) {
    const { page = 1, limit = 10, status, search, sortBy = 'startTime', sortOrder = 'ASC' } = query;

    const qb = this.eventRepository
      .createQueryBuilder('event')
      .leftJoinAndSelect('event.createdBy', 'createdBy');

    if (userRole === UserRole.ADMIN) {
      // all
    } else if (userId) {
      qb.andWhere('(event.moderationStatus = :approved OR event.createdById = :userId)', {
        approved: ModerationStatus.APPROVED,
        userId,
      });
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

    const [events, total] = await qb
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    const taken = await this.seatsTakenFor(events.map((e) => e.id));
    const data = events.map((e) => this.withSeats(e, taken.get(e.id) ?? 0));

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
        status: In([EventRegistrationStatus.REGISTERED, EventRegistrationStatus.WAITLISTED]),
      },
    });

    const taken = await this.seatsTakenFor([event.id]);
    return { ...this.withSeats(event, taken.get(event.id) ?? 0), registrationCount };
  }

  async update(id: string, dto: UpdateEventDto, userId: string, userRole: UserRole) {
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
    if (dto.posterUrl !== undefined) event.posterUrl = dto.posterUrl || null;
    if (dto.externalLink !== undefined) event.externalLink = dto.externalLink || null;
    if (dto.status !== undefined) event.status = dto.status;

    if (userRole === UserRole.ADMIN) {
      if (dto.feeAmount !== undefined) {
        event.feeAmount = Number(dto.feeAmount);
      }
      if (dto.isPaid !== undefined) {
        event.isPaid = dto.isPaid;
      } else if (dto.feeAmount !== undefined) {
        event.isPaid = Number(dto.feeAmount) > 0;
      }
      if (dto.raastMerchantId !== undefined) {
        event.raastMerchantId = dto.raastMerchantId;
      }
      if (!event.isPaid || Number(event.feeAmount) <= 0) {
        event.isPaid = false;
        event.feeAmount = 0;
        event.raastMerchantId = null;
      } else if (!event.raastMerchantId) {
        event.raastMerchantId = 'UNISERVE-RAAST-001';
      }
    }

    await this.eventRepository.save(event);
    return this.findOne(event.id, userId, userRole);
  }

  async cancel(id: string, userId: string, userRole: UserRole) {
    const before = await this.eventRepository.findOne({ where: { id } });
    const updated = await this.update(id, { status: EventStatus.CANCELLED }, userId, userRole);
    if (before && before.status !== EventStatus.CANCELLED) {
      // Tell everyone holding a seat or on the waitlist.
      const regs = await this.registrationRepository.find({
        where: {
          eventId: id,
          status: In([...SEAT_HOLDING_STATUSES, EventRegistrationStatus.WAITLISTED]),
        },
      });
      const paid = Number(before.feeAmount ?? 0) > 0;
      await this.notifications.notifyUsers(
        regs.map((r) => r.userId),
        {
          title: 'Event cancelled',
          message: `"${before.title}" has been cancelled by the organiser.${paid ? ' If you paid, contact the organiser for a refund.' : ''}`,
          type: 'WARNING',
          relatedEntityType: 'CampusEvent',
          relatedEntityId: id,
        },
      );
    }
    return updated;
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

  async register(eventId: string, userId: string, dto: RegisterEventDto) {
    const event = await this.eventRepository.findOne({
      where: { id: eventId },
    });

    if (!event) {
      throw new NotFoundException('Event not found');
    }

    if (event.moderationStatus !== ModerationStatus.APPROVED) {
      throw new BadRequestException('Cannot register for an event that is not approved');
    }

    if (event.status === EventStatus.CANCELLED || event.status === EventStatus.COMPLETED) {
      throw new BadRequestException('Cannot register for a cancelled or completed event');
    }

    const existing = await this.registrationRepository.findOne({
      where: { eventId, userId },
    });

    if (existing && existing.status !== EventRegistrationStatus.CANCELLED) {
      throw new ConflictException('Already registered for this event');
    }

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const qty = dto.ticketQuantity;
      const takenRow = await queryRunner.manager
        .createQueryBuilder(EventRegistration, 'r')
        .select('COALESCE(SUM(r.ticketQuantity), 0)::int', 'taken')
        .where('r.eventId = :eventId', { eventId })
        .andWhere('r.status IN (:...held)', { held: SEAT_HOLDING_STATUSES })
        .getRawOne<{ taken: number }>();
      const seatsLeft = Math.max(0, event.capacity - Number(takenRow?.taken ?? 0));

      if (seatsLeft > 0 && qty > seatsLeft) {
        throw new BadRequestException(
          `Only ${seatsLeft} seat${seatsLeft === 1 ? '' : 's'} left. Reduce the number of tickets.`,
        );
      }

      const paidEvent = this.isPaidEvent(event);
      let status: EventRegistrationStatus;
      let paymentStatus: PaymentStatus;

      if (seatsLeft === 0) {
        status = EventRegistrationStatus.WAITLISTED;
        paymentStatus = PaymentStatus.NOT_REQUIRED;
      } else if (paidEvent) {
        status = EventRegistrationStatus.PAYMENT_PENDING;
        paymentStatus = PaymentStatus.PENDING;
      } else {
        status = EventRegistrationStatus.REGISTERED;
        paymentStatus = PaymentStatus.NOT_REQUIRED;
      }

      const barcode = this.generateBarcode();
      let registration: EventRegistration;

      if (existing) {
        existing.status = status;
        existing.paymentStatus = paymentStatus;
        existing.raastReference = null;
        existing.paidAt = null;
        existing.amountPaid = null;
        existing.approvedById = null;
        existing.approvedAt = null;
        existing.attendeeName = dto.attendeeName;
        existing.attendeePhone = dto.attendeePhone;
        existing.ticketQuantity = qty;
        if (!existing.barcode) {
          existing.barcode = barcode;
        }
        registration = await queryRunner.manager.save(existing);
      } else {
        registration = queryRunner.manager.create(EventRegistration, {
          eventId,
          userId,
          status,
          paymentStatus,
          barcode,
          attendeeName: dto.attendeeName,
          attendeePhone: dto.attendeePhone,
          ticketQuantity: qty,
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

  async submitPayment(eventId: string, userId: string, dto: PayEventDto) {
    const registration = await this.registrationRepository.findOne({
      where: { eventId, userId },
      relations: { event: true },
    });

    if (!registration) {
      throw new NotFoundException('Registration not found');
    }

    return this.applyRaastPayment(registration, dto.raastReference.trim());
  }

  async simulateRaast(regId: string, userId: string, userRole: UserRole) {
    // Demo helper only: in production a payment must carry a real Raast reference.
    if (process.env.NODE_ENV === 'production') {
      throw new NotFoundException();
    }
    const registration = await this.registrationRepository.findOne({
      where: { id: regId },
      relations: { event: true },
    });

    if (!registration) {
      throw new NotFoundException('Registration not found');
    }

    if (registration.userId !== userId && userRole !== UserRole.ADMIN) {
      throw new ForbiddenException(
        'Only the registration owner or an admin can simulate Raast payment',
      );
    }

    const raastReference = `RAAST-${Date.now()}`;
    return this.applyRaastPayment(registration, raastReference);
  }

  async approvePayment(regId: string, adminId: string) {
    const registration = await this.registrationRepository.findOne({
      where: { id: regId },
      relations: { event: true, user: true },
    });

    if (!registration) {
      throw new NotFoundException('Registration not found');
    }

    if (registration.status !== EventRegistrationStatus.AWAITING_APPROVAL) {
      throw new BadRequestException('Only registrations awaiting approval can be approved');
    }

    if (registration.paymentStatus !== PaymentStatus.PAID) {
      throw new BadRequestException('Payment has not been marked as paid');
    }

    // Seats were reserved when the student registered, so no capacity check here.
    registration.status = EventRegistrationStatus.REGISTERED;
    registration.approvedById = adminId;
    registration.approvedAt = new Date();
    if (!registration.barcode) {
      registration.barcode = this.generateBarcode();
    }

    const saved = await this.registrationRepository.save(registration);
    await this.notifications.notifyUser(registration.userId, {
      title: 'Payment verified',
      message: `You are registered for "${registration.event?.title ?? 'the event'}". Download your entry slip from Events.`,
      type: 'SUCCESS',
      relatedEntityType: 'EventRegistration',
      relatedEntityId: registration.id,
    });
    return saved;
  }

  async rejectPayment(regId: string, reason?: string) {
    const registration = await this.registrationRepository.findOne({
      where: { id: regId },
      relations: { event: true, user: true },
    });

    if (!registration) {
      throw new NotFoundException('Registration not found');
    }

    if (
      registration.status !== EventRegistrationStatus.AWAITING_APPROVAL &&
      registration.status !== EventRegistrationStatus.PAYMENT_PENDING
    ) {
      throw new BadRequestException(
        'Only payment-pending or awaiting-approval registrations can be rejected',
      );
    }

    registration.status = EventRegistrationStatus.CANCELLED;
    registration.paymentStatus = PaymentStatus.FAILED;
    const saved = await this.registrationRepository.save(registration);
    await this.notifications.notifyUser(registration.userId, {
      title: 'Payment not verified',
      message: `Your payment for "${registration.event?.title ?? 'the event'}" could not be verified, so the registration was cancelled and the seats released.${reason ? ` Reason: ${reason}` : ''} You can book again with a correct transaction ID.`,
      type: 'WARNING',
      relatedEntityType: 'EventRegistration',
      relatedEntityId: registration.id,
    });
    return saved;
  }

  async getPendingPayments() {
    return this.registrationRepository.find({
      where: { status: EventRegistrationStatus.AWAITING_APPROVAL },
      relations: { user: true, event: true },
      order: { paidAt: 'ASC', createdAt: 'ASC' },
    });
  }

  async getSlipPdf(
    regId: string,
    userId: string,
    userRole: UserRole,
  ): Promise<{ buffer: Buffer; filename: string }> {
    const registration = await this.registrationRepository.findOne({
      where: { id: regId },
      relations: { user: true, event: true },
    });

    if (!registration) {
      throw new NotFoundException('Registration not found');
    }

    // Someone else's ticket is reported as missing, not forbidden.
    if (registration.userId !== userId && userRole !== UserRole.ADMIN) {
      throw new NotFoundException('Registration not found');
    }

    if (registration.status !== EventRegistrationStatus.REGISTERED) {
      throw new BadRequestException(
        'Slip is only available for confirmed (REGISTERED) registrations',
      );
    }

    if (!registration.barcode) {
      registration.barcode = this.generateBarcode();
      await this.registrationRepository.save(registration);
    }

    const buffer = await this.generateSlipPdf(registration);
    const safeTitle = (registration.event?.title || 'event')
      .replace(/[^a-z0-9]+/gi, '-')
      .slice(0, 40);
    return {
      buffer,
      filename: `uniserve-slip-${safeTitle}-${registration.id.slice(0, 8)}.pdf`,
    };
  }

  async cancelRegistration(eventId: string, userId: string) {
    const registration = await this.registrationRepository.findOne({
      where: { eventId, userId },
      relations: { event: true },
    });

    if (!registration) {
      throw new NotFoundException('Registration not found');
    }

    if (registration.status === EventRegistrationStatus.CANCELLED) {
      throw new BadRequestException('Registration is already cancelled');
    }

    const wasRegistered = registration.status === EventRegistrationStatus.REGISTERED;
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
        const event =
          registration.event || (await this.eventRepository.findOne({ where: { id: eventId } }));

        if (event && this.isPaidEvent(event)) {
          nextWaitlisted.status = EventRegistrationStatus.PAYMENT_PENDING;
          nextWaitlisted.paymentStatus = PaymentStatus.PENDING;
          nextWaitlisted.raastReference = null;
          nextWaitlisted.paidAt = null;
          nextWaitlisted.amountPaid = null;
          nextWaitlisted.approvedById = null;
          nextWaitlisted.approvedAt = null;
        } else {
          nextWaitlisted.status = EventRegistrationStatus.REGISTERED;
          nextWaitlisted.paymentStatus = PaymentStatus.NOT_REQUIRED;
        }

        if (!nextWaitlisted.barcode) {
          nextWaitlisted.barcode = this.generateBarcode();
        }
        await this.registrationRepository.save(nextWaitlisted);
      }
    }

    return { message: 'Registration cancelled successfully' };
  }

  async getRegistrations(eventId: string, userId: string, userRole: UserRole) {
    const event = await this.eventRepository.findOne({
      where: { id: eventId },
    });

    if (!event) {
      throw new NotFoundException('Event not found');
    }

    if (event.createdById !== userId && userRole !== UserRole.ADMIN) {
      throw new ForbiddenException('Only the organizer or an admin can view registrations');
    }

    return this.registrationRepository.find({
      where: { eventId },
      relations: { user: true },
      order: { createdAt: 'ASC' },
    });
  }

  async getTicket(eventId: string, regId: string, userId: string, userRole: UserRole) {
    const registration = await this.registrationRepository.findOne({
      where: { id: regId, eventId },
      relations: { user: true, event: true },
    });

    if (!registration) {
      throw new NotFoundException('Registration not found');
    }

    // Someone else's ticket is reported as missing, not forbidden.
    if (registration.userId !== userId && userRole !== UserRole.ADMIN) {
      throw new NotFoundException('Registration not found');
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
      paymentStatus: registration.paymentStatus,
      raastReference: registration.raastReference,
      amountPaid: registration.amountPaid,
      paidAt: registration.paidAt,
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
            isPaid: registration.event.isPaid,
            feeAmount: registration.event.feeAmount,
            raastMerchantId: registration.event.raastMerchantId,
          }
        : undefined,
      user: registration.user
        ? {
            id: registration.user.id,
            name: registration.user.name,
            email: registration.user.email,
            registrationId: registration.user.registrationId,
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

  private async applyRaastPayment(registration: EventRegistration, raastReference: string) {
    if (registration.status === EventRegistrationStatus.CANCELLED) {
      throw new BadRequestException('Registration is cancelled');
    }

    if (registration.status === EventRegistrationStatus.REGISTERED) {
      throw new BadRequestException('Registration is already confirmed');
    }

    if (registration.status === EventRegistrationStatus.AWAITING_APPROVAL) {
      throw new ConflictException('Payment already submitted and awaiting approval');
    }

    if (registration.status === EventRegistrationStatus.WAITLISTED) {
      throw new BadRequestException('You are on the waitlist; payment is not required yet');
    }

    if (registration.status !== EventRegistrationStatus.PAYMENT_PENDING) {
      throw new BadRequestException('Registration is not awaiting payment');
    }

    const event = registration.event;
    if (!event || !this.isPaidEvent(event)) {
      throw new BadRequestException('This event does not require payment');
    }

    registration.raastReference = raastReference;
    registration.paymentStatus = PaymentStatus.PAID;
    registration.paidAt = new Date();
    registration.amountPaid = Number(event.feeAmount) * (registration.ticketQuantity || 1);
    registration.status = EventRegistrationStatus.AWAITING_APPROVAL;

    return this.registrationRepository.save(registration);
  }

  /** Seats held per event: confirmed tickets plus tickets waiting on payment. */
  private async seatsTakenFor(eventIds: string[]): Promise<Map<string, number>> {
    if (!eventIds.length) return new Map();
    const rows = await this.registrationRepository
      .createQueryBuilder('r')
      .select('r.eventId', 'eventId')
      .addSelect('COALESCE(SUM(r.ticketQuantity), 0)::int', 'taken')
      .where('r.eventId IN (:...eventIds)', { eventIds })
      .andWhere('r.status IN (:...held)', { held: SEAT_HOLDING_STATUSES })
      .groupBy('r.eventId')
      .getRawMany<{ eventId: string; taken: number }>();
    return new Map(rows.map((r) => [r.eventId, Number(r.taken)]));
  }

  private withSeats<T extends CampusEvent>(event: T, taken: number) {
    return Object.assign(event, {
      seatsTaken: taken,
      seatsLeft: Math.max(0, event.capacity - taken),
    });
  }

  private isPaidEvent(event: CampusEvent): boolean {
    return Boolean(event.isPaid) && Number(event.feeAmount) > 0;
  }

  private generateBarcode(): string {
    const short = randomBytes(4).toString('hex').toUpperCase();
    return `US-EVT-${short}`;
  }

  private generateSlipPdf(registration: EventRegistration): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ margin: 50, size: 'A4' });
      const chunks: Buffer[] = [];

      doc.on('data', (chunk: Buffer) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      const event = registration.event;
      const user = registration.user;
      const feeLabel = this.isPaidEvent(event)
        ? `PKR ${Number(event.feeAmount).toFixed(2)}`
        : 'Free';
      const issuedAt = new Date().toLocaleString('en-PK', {
        dateStyle: 'medium',
        timeStyle: 'short',
      });

      doc
        .fontSize(11)
        .fillColor('#1a365d')
        .text('AIR UNIVERSITY · UniServe Campus Platform', { align: 'center' });
      doc.moveDown(0.3);
      doc
        .fontSize(18)
        .fillColor('#000000')
        .text('UniServe Event Registration Slip', { align: 'center' });
      doc.moveDown(0.2);
      doc.strokeColor('#1a365d').lineWidth(1.5).moveTo(50, doc.y).lineTo(545, doc.y).stroke();
      doc.moveDown(1.2);

      doc.fontSize(12).fillColor('#111');
      doc.text('Student Details', { underline: true });
      doc.moveDown(0.4);
      doc.fontSize(11);
      doc.text(`Name: ${user?.name ?? '—'}`);
      doc.text(`Registration / Roll ID: ${user?.registrationId ?? '—'}`);
      doc.text(`Email: ${user?.email ?? '—'}`);
      doc.moveDown(1);

      doc.fontSize(12).text('Event Details', { underline: true });
      doc.moveDown(0.4);
      doc.fontSize(11);
      doc.text(`Title: ${event?.title ?? '—'}`);
      doc.text(`Location: ${event?.location ?? '—'}`);
      doc.text(`City: ${event?.city ?? '—'}`);
      doc.text(`Venue Type: ${event?.venueType ?? '—'}`);
      doc.text(
        `Start: ${event?.startTime ? new Date(event.startTime).toLocaleString('en-PK') : '—'}`,
      );
      doc.text(`End: ${event?.endTime ? new Date(event.endTime).toLocaleString('en-PK') : '—'}`);
      doc.moveDown(1);

      doc.fontSize(12).text('Registration & Payment', { underline: true });
      doc.moveDown(0.4);
      doc.fontSize(11);
      doc.text(`Registration ID: ${registration.id}`);
      doc.text(`Fee: ${feeLabel}`);
      doc.text(`Payment Status: ${registration.paymentStatus}`);
      if (registration.raastReference) {
        doc.text(`Raast Reference: ${registration.raastReference}`);
      }
      if (registration.amountPaid != null) {
        doc.text(`Amount Paid: PKR ${Number(registration.amountPaid).toFixed(2)}`);
      }
      doc.text(`Barcode: ${registration.barcode ?? '—'}`);
      doc.text(`Issued: ${issuedAt}`);
      doc.moveDown(2);

      // Simple barcode-style block
      if (registration.barcode) {
        doc.fontSize(10).fillColor('#333').text('Entry Barcode', {
          align: 'center',
        });
        doc.moveDown(0.3);
        doc
          .font('Courier-Bold')
          .fontSize(16)
          .fillColor('#000')
          .text(registration.barcode, { align: 'center' });
        doc.font('Helvetica');
      }

      doc.moveDown(3);
      doc.fontSize(9).fillColor('#888888').text('Official UniServe Slip', {
        align: 'center',
      });
      doc
        .fontSize(8)
        .fillColor('#aaaaaa')
        .text('This document confirms registration. Present barcode at the venue entrance.', {
          align: 'center',
        });

      doc.end();
    });
  }

  private assertCanManage(event: CampusEvent, userId: string, userRole: UserRole) {
    if (event.createdById !== userId && userRole !== UserRole.ADMIN) {
      throw new ForbiddenException('Only the organizer or an admin can manage this event');
    }
  }
}
