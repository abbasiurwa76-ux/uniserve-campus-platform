import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, Between, In } from 'typeorm';
import { Booking } from '../database/entities/booking.entity';
import { Facility } from '../database/entities/facility.entity';
import { User } from '../database/entities/user.entity';
import { BookingStatus, UserRole } from '../common/enums';
import { NotificationsService } from '../notifications/notifications.service';
import { AiService } from '../ai/ai.service';

/** Longer than this and a person should look at it, however clean it is. */
const AUTO_APPROVE_MAX_HOURS = 4;

export const MAX_BOOKING_HOURS = 4;
const MAX_ADVANCE_DAYS = 120;
/** Facilities can be booked between these local hours. */
export const OPEN_HOUR = 8;
export const CLOSE_HOUR = 21;
const isStaffRole = (role?: UserRole) =>
  role === UserRole.ADMIN || role === UserRole.DEPARTMENT_OFFICER;
const fmt = (d: Date) => d.toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });

/** Shared time-window rules for create / recurring / reschedule. */
function assertValidWindow(start: Date, end: Date) {
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    throw new BadRequestException('Invalid start or end time');
  }
  if (start >= end) throw new BadRequestException('End time must be after start time');
  if (start < new Date()) throw new BadRequestException('Cannot book in the past');
  if (end.getTime() - start.getTime() > MAX_BOOKING_HOURS * 3_600_000) {
    throw new BadRequestException(`A booking cannot be longer than ${MAX_BOOKING_HOURS} hours`);
  }
  if (start.getTime() > Date.now() + MAX_ADVANCE_DAYS * 86_400_000) {
    throw new BadRequestException(`Bookings can be made at most ${MAX_ADVANCE_DAYS} days ahead`);
  }
  const closing = new Date(start);
  closing.setHours(CLOSE_HOUR, 0, 0, 0);
  if (start.getHours() < OPEN_HOUR || end > closing) {
    throw new BadRequestException(
      `Facilities can be booked between ${String(OPEN_HOUR).padStart(2, '0')}:00 and ${CLOSE_HOUR}:00 on the same day`,
    );
  }
}
import {
  CreateBookingDto,
  CreateRecurringBookingDto,
  RescheduleBookingDto,
  ApproveBookingDto,
  RejectBookingDto,
  QueryBookingsDto,
} from './dto';

@Injectable()
export class BookingsService {
  constructor(
    @InjectRepository(Booking)
    private readonly bookingRepository: Repository<Booking>,
    @InjectRepository(Facility)
    private readonly facilityRepository: Repository<Facility>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly dataSource: DataSource,
    private readonly notifications: NotificationsService,
    private readonly ai: AiService,
  ) {}

  /** AI check for a single booking: auto-confirm or leave for an admin, with the reason. */
  private async screenBooking(start: Date, end: Date, purpose?: string) {
    const hours = (end.getTime() - start.getTime()) / 3_600_000;
    if (hours > AUTO_APPROVE_MAX_HOURS) {
      return {
        approve: false,
        note: `Held by AI: ${hours.toFixed(1)} hours is longer than ${AUTO_APPROVE_MAX_HOURS}, needs a person`,
      };
    }
    const review = await this.ai.reviewContent('Facility booking', purpose ?? '');
    if (review.decision === 'SPAM') {
      return { approve: false, note: `Held by AI: ${review.note}` };
    }
    return { approve: true, note: 'Auto-approved by AI: slot was free and the purpose looks fine' };
  }

  async create(createBookingDto: CreateBookingDto, userId: string) {
    const { facilityId, startTime, endTime, purpose } = createBookingDto;

    const start = new Date(startTime);
    const end = new Date(endTime);
    assertValidWindow(start, end);

    // Check facility exists and is available
    const facility = await this.facilityRepository.findOne({
      where: { id: facilityId },
    });

    if (!facility) {
      throw new NotFoundException('Facility not found');
    }

    if (!facility.isAvailable) {
      throw new BadRequestException('Facility is not available for booking');
    }

    const screening = await this.screenBooking(start, end, purpose);

    // Use transaction for conflict detection
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Check for conflicts with FOR UPDATE lock
      const conflicts = await queryRunner.manager
        .createQueryBuilder(Booking, 'booking')
        .setLock('pessimistic_write')
        .where('booking.facilityId = :facilityId', { facilityId })
        .andWhere('booking.status IN (:...statuses)', {
          statuses: [BookingStatus.PENDING, BookingStatus.APPROVED],
        })
        .andWhere('(booking.startTime < :endTime AND booking.endTime > :startTime)', {
          startTime: start,
          endTime: end,
        })
        .getMany();

      if (conflicts.length > 0) {
        throw new ConflictException(
          `Facility is already booked from ${conflicts[0].startTime.toLocaleString()} to ${conflicts[0].endTime.toLocaleString()}`,
        );
      }

      // Create booking
      const booking = this.bookingRepository.create({
        facilityId,
        userId,
        startTime: start,
        endTime: end,
        purpose,
        status: screening.approve ? BookingStatus.APPROVED : BookingStatus.PENDING,
        aiReviewNote: screening.note,
      });

      await queryRunner.manager.save(booking);
      await queryRunner.commitTransaction();

      if (screening.approve) {
        await this.notifications.notifyUser(userId, {
          title: 'Booking confirmed',
          message: `${facility.name} on ${fmt(start)} is confirmed. The slot was free, so it was approved automatically.`,
          type: 'SUCCESS',
          relatedEntityType: 'Booking',
          relatedEntityId: booking.id,
        });
        return this.findOne(booking.id);
      }

      await this.notifications.notifyRoles([UserRole.ADMIN], {
        title: 'Booking held for review',
        message: `${facility.name}: ${fmt(start)} - ${fmt(end)}${purpose ? ` (${purpose})` : ''}`,
        type: 'ACTION',
        relatedEntityType: 'Booking',
        relatedEntityId: booking.id,
      });

      return this.findOne(booking.id);
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async createRecurring(dto: CreateRecurringBookingDto, userId: string) {
    const { facilityId, startTime, endTime, occurrences, purpose } = dto;

    const start = new Date(startTime);
    const end = new Date(endTime);
    assertValidWindow(start, end);

    // Check facility
    const facility = await this.facilityRepository.findOne({
      where: { id: facilityId },
    });

    if (!facility || !facility.isAvailable) {
      throw new BadRequestException('Facility not available');
    }

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const bookings: Booking[] = [];

      const parentConflicts = await queryRunner.manager
        .createQueryBuilder(Booking, 'booking')
        .setLock('pessimistic_write')
        .where('booking.facilityId = :facilityId', { facilityId })
        .andWhere('booking.status IN (:...statuses)', {
          statuses: [BookingStatus.PENDING, BookingStatus.APPROVED],
        })
        .andWhere('(booking.startTime < :endTime AND booking.endTime > :startTime)', {
          startTime: start,
          endTime: end,
        })
        .getCount();
      if (parentConflicts > 0) {
        throw new ConflictException(`Conflict detected for week 1 (${start.toLocaleDateString()})`);
      }

      // Create parent booking
      const parentBooking = this.bookingRepository.create({
        facilityId,
        userId,
        startTime: start,
        endTime: end,
        purpose,
        status: BookingStatus.PENDING,
        isRecurring: true,
        recurrencePattern: 'WEEKLY',
      });

      await queryRunner.manager.save(parentBooking);
      bookings.push(parentBooking);

      // Create recurring bookings (weekly)
      for (let i = 1; i < occurrences; i++) {
        const weekStart = new Date(start);
        weekStart.setDate(weekStart.getDate() + i * 7);

        const weekEnd = new Date(end);
        weekEnd.setDate(weekEnd.getDate() + i * 7);

        // Check conflicts
        const conflicts = await queryRunner.manager
          .createQueryBuilder(Booking, 'booking')
          .setLock('pessimistic_write')
          .where('booking.facilityId = :facilityId', { facilityId })
          .andWhere('booking.status IN (:...statuses)', {
            statuses: [BookingStatus.PENDING, BookingStatus.APPROVED],
          })
          .andWhere('(booking.startTime < :endTime AND booking.endTime > :startTime)', {
            startTime: weekStart,
            endTime: weekEnd,
          })
          .getMany();

        if (conflicts.length > 0) {
          throw new ConflictException(
            `Conflict detected for week ${i + 1} (${weekStart.toLocaleDateString()})`,
          );
        }

        const childBooking = this.bookingRepository.create({
          facilityId,
          userId,
          startTime: weekStart,
          endTime: weekEnd,
          purpose,
          status: BookingStatus.PENDING,
          isRecurring: true,
          parentBookingId: parentBooking.id,
          recurrencePattern: 'WEEKLY',
        });

        await queryRunner.manager.save(childBooking);
        bookings.push(childBooking);
      }

      await queryRunner.commitTransaction();

      return {
        message: `Created ${bookings.length} recurring bookings`,
        bookings: bookings.map((b) => ({
          id: b.id,
          startTime: b.startTime,
          endTime: b.endTime,
        })),
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async findAll(query: QueryBookingsDto, userId: string, userRole: UserRole) {
    const {
      page = 1,
      limit = 10,
      status,
      facilityId,
      userId: filterUserId,
      startDate,
      endDate,
    } = query;

    const queryBuilder = this.bookingRepository
      .createQueryBuilder('booking')
      .leftJoinAndSelect('booking.user', 'user')
      .leftJoinAndSelect('booking.facility', 'facility');

    // Students and faculty only ever see their own bookings; staff see all.
    if (!isStaffRole(userRole)) {
      queryBuilder.where('booking.userId = :userId', { userId });
    }

    // Filters
    if (status) {
      queryBuilder.andWhere('booking.status = :status', { status });
    }
    if (facilityId) {
      queryBuilder.andWhere('booking.facilityId = :facilityId', { facilityId });
    }
    if (filterUserId && isStaffRole(userRole)) {
      queryBuilder.andWhere('booking.userId = :filterUserId', { filterUserId });
    }
    if (startDate && endDate) {
      queryBuilder.andWhere('booking.startTime BETWEEN :startDate AND :endDate', {
        startDate: new Date(startDate),
        endDate: new Date(endDate),
      });
    }

    // Sorting
    queryBuilder.orderBy('booking.startTime', 'ASC');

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
    const booking = await this.bookingRepository.findOne({
      where: { id },
      relations: { user: true, facility: true },
    });

    // Non-staff can only open their own bookings (404 avoids leaking ids).
    if (!booking || (userId && !isStaffRole(userRole) && booking.userId !== userId)) {
      throw new NotFoundException('Booking not found');
    }

    return booking;
  }

  async approve(id: string, approveDto: ApproveBookingDto, userId: string) {
    const booking = await this.bookingRepository.findOne({ where: { id } });

    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    if (booking.status !== BookingStatus.PENDING) {
      throw new BadRequestException('Only pending bookings can be approved');
    }

    if (booking.startTime < new Date()) {
      throw new BadRequestException('This booking is already in the past');
    }

    // Two overlapping requests can both be PENDING; only one may be APPROVED.
    const clash = await this.bookingRepository
      .createQueryBuilder('b')
      .where('b.facilityId = :facilityId', { facilityId: booking.facilityId })
      .andWhere('b.id != :id', { id })
      .andWhere('b.status = :approved', { approved: BookingStatus.APPROVED })
      .andWhere('(b.startTime < :end AND b.endTime > :start)', {
        start: booking.startTime,
        end: booking.endTime,
      })
      .getCount();
    if (clash > 0) {
      throw new ConflictException('Another approved booking already uses this slot');
    }

    booking.status = BookingStatus.APPROVED;
    booking.approvedById = userId;

    await this.bookingRepository.save(booking);

    const full = await this.findOne(id);
    await this.notifications.notifyUser(booking.userId, {
      title: 'Booking approved',
      message: `${full.facility?.name ?? 'Facility'} on ${fmt(booking.startTime)} is confirmed.${approveDto.notes ? ` Note: ${approveDto.notes}` : ''}`,
      type: 'SUCCESS',
      relatedEntityType: 'Booking',
      relatedEntityId: id,
    });
    return full;
  }

  async reject(id: string, rejectDto: RejectBookingDto, _adminId: string) {
    const booking = await this.bookingRepository.findOne({ where: { id } });

    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    if (booking.status !== BookingStatus.PENDING) {
      throw new BadRequestException('Only pending bookings can be rejected');
    }

    booking.status = BookingStatus.REJECTED;
    booking.rejectionReason = rejectDto.reason || null;

    await this.bookingRepository.save(booking);

    const full = await this.findOne(id);
    await this.notifications.notifyUser(booking.userId, {
      title: 'Booking rejected',
      message: `${full.facility?.name ?? 'Facility'} on ${fmt(booking.startTime)} was rejected.${rejectDto.reason ? ` Reason: ${rejectDto.reason}` : ''}`,
      type: 'WARNING',
      relatedEntityType: 'Booking',
      relatedEntityId: id,
    });
    return full;
  }

  async cancel(id: string, userId: string, userRole: UserRole) {
    const booking = await this.bookingRepository.findOne({ where: { id } });

    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    // Only staff may cancel someone else's booking; to anyone else it does not
    // exist (404, like findOne), so booking ids cannot be probed.
    if (!isStaffRole(userRole) && booking.userId !== userId) {
      throw new NotFoundException('Booking not found');
    }

    if (![BookingStatus.PENDING, BookingStatus.APPROVED].includes(booking.status)) {
      throw new BadRequestException('Booking cannot be cancelled');
    }

    booking.status = BookingStatus.CANCELLED;
    await this.bookingRepository.save(booking);

    if (booking.userId !== userId) {
      await this.notifications.notifyUser(booking.userId, {
        title: 'Booking cancelled',
        message: `Your booking on ${fmt(booking.startTime)} was cancelled by campus staff.`,
        type: 'WARNING',
        relatedEntityType: 'Booking',
        relatedEntityId: id,
      });
    }
    return this.findOne(id);
  }

  async reschedule(
    id: string,
    rescheduleDto: RescheduleBookingDto,
    userId: string,
    userRole: UserRole,
  ) {
    const booking = await this.bookingRepository.findOne({ where: { id } });

    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    // Only staff may reschedule someone else's booking; to anyone else it does not
    // exist (404, like findOne), so booking ids cannot be probed.
    if (!isStaffRole(userRole) && booking.userId !== userId) {
      throw new NotFoundException('Booking not found');
    }

    if (booking.status !== BookingStatus.PENDING) {
      throw new BadRequestException('Only pending bookings can be rescheduled');
    }

    const newStart = new Date(rescheduleDto.startTime);
    const newEnd = new Date(rescheduleDto.endTime);
    assertValidWindow(newStart, newEnd);

    // Check conflicts
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const conflicts = await queryRunner.manager
        .createQueryBuilder(Booking, 'booking')
        .setLock('pessimistic_write')
        .where('booking.facilityId = :facilityId', {
          facilityId: booking.facilityId,
        })
        .andWhere('booking.id != :bookingId', { bookingId: id })
        .andWhere('booking.status IN (:...statuses)', {
          statuses: [BookingStatus.PENDING, BookingStatus.APPROVED],
        })
        .andWhere('(booking.startTime < :endTime AND booking.endTime > :startTime)', {
          startTime: newStart,
          endTime: newEnd,
        })
        .getMany();

      if (conflicts.length > 0) {
        throw new ConflictException('Facility is already booked at the new time');
      }

      booking.startTime = newStart;
      booking.endTime = newEnd;

      await queryRunner.manager.save(booking);
      await queryRunner.commitTransaction();

      return this.findOne(id);
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async getCalendar(
    facilityId: string,
    startDate: string,
    endDate: string,
    userId?: string,
    userRole?: UserRole,
  ) {
    const from = new Date(startDate);
    const to = new Date(endDate);
    if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || from >= to) {
      throw new BadRequestException('startDate and endDate must be valid dates (start before end)');
    }
    if (to.getTime() - from.getTime() > 93 * 86_400_000) {
      throw new BadRequestException('Calendar range cannot exceed 3 months');
    }
    const staff = isStaffRole(userRole);
    const bookings = await this.bookingRepository.find({
      where: {
        facilityId,
        startTime: Between(from, to),
        status: In([BookingStatus.PENDING, BookingStatus.APPROVED]),
      },
      relations: { user: true },
      order: { startTime: 'ASC' as const },
    });

    // Format for FullCalendar
    // Other people's bookings are shown as "Booked" to non-staff (privacy).
    return bookings.map((booking) => {
      const visible = staff || booking.userId === userId;
      return {
        id: booking.id,
        title: visible ? booking.purpose || `Booking by ${booking.user.name}` : 'Booked',
        start: booking.startTime,
        end: booking.endTime,
        color: booking.status === BookingStatus.APPROVED ? '#28a745' : '#ffc107',
        extendedProps: {
          status: booking.status,
          userId: visible ? booking.userId : undefined,
          userName: visible ? booking.user.name : undefined,
        },
      };
    });
  }

  /**
   * Busy intervals (pending + approved) for one facility on one local day.
   * Returns times only, never who booked, so any user can plan around them.
   */
  async getDaySlots(facilityId: string, date: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date ?? '')) {
      throw new BadRequestException('date must be YYYY-MM-DD');
    }
    const [y, m, d] = date.split('-').map(Number);
    const dayStart = new Date(y, m - 1, d, 0, 0, 0, 0);
    if (Number.isNaN(dayStart.getTime()) || dayStart.getDate() !== d) {
      throw new BadRequestException('Invalid date');
    }
    const dayEnd = new Date(y, m - 1, d + 1, 0, 0, 0, 0);
    const facility = await this.facilityRepository.findOne({ where: { id: facilityId } });
    if (!facility) throw new NotFoundException('Facility not found');

    const busy = await this.bookingRepository
      .createQueryBuilder('booking')
      .where('booking.facilityId = :facilityId', { facilityId })
      .andWhere('booking.status IN (:...statuses)', {
        statuses: [BookingStatus.PENDING, BookingStatus.APPROVED],
      })
      .andWhere('booking.startTime < :dayEnd AND booking.endTime > :dayStart', { dayStart, dayEnd })
      .orderBy('booking.startTime', 'ASC')
      .getMany();

    return {
      date,
      openHour: OPEN_HOUR,
      closeHour: CLOSE_HOUR,
      maxHours: MAX_BOOKING_HOURS,
      facility: { id: facility.id, name: facility.name, capacity: facility.capacity },
      busy: busy.map((b) => ({ startTime: b.startTime, endTime: b.endTime, status: b.status })),
    };
  }

  async checkAvailability(facilityId: string, startTime: string, endTime: string) {
    const start = new Date(startTime);
    const end = new Date(endTime);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start >= end) {
      throw new BadRequestException('startTime and endTime must be valid (start before end)');
    }

    const conflicts = await this.bookingRepository
      .createQueryBuilder('booking')
      .where('booking.facilityId = :facilityId', { facilityId })
      .andWhere('booking.status IN (:...statuses)', {
        statuses: [BookingStatus.PENDING, BookingStatus.APPROVED],
      })
      .andWhere('(booking.startTime < :endTime AND booking.endTime > :startTime)', {
        startTime: start,
        endTime: end,
      })
      .getMany();

    return {
      available: conflicts.length === 0,
      conflicts: conflicts.map((c) => ({
        id: c.id,
        startTime: c.startTime,
        endTime: c.endTime,
        status: c.status,
      })),
    };
  }
}
