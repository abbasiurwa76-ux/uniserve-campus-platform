import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, Between, LessThanOrEqual, MoreThanOrEqual } from 'typeorm';
import { Booking } from '../database/entities/booking.entity';
import { Facility } from '../database/entities/facility.entity';
import { User } from '../database/entities/user.entity';
import { BookingStatus, UserRole } from '../common/enums';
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
  ) {}

  async create(createBookingDto: CreateBookingDto, userId: string) {
    const { facilityId, startTime, endTime, purpose } = createBookingDto;

    // Validate times
    const start = new Date(startTime);
    const end = new Date(endTime);

    if (start >= end) {
      throw new BadRequestException('End time must be after start time');
    }

    if (start < new Date()) {
      throw new BadRequestException('Cannot book in the past');
    }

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
        .andWhere(
          '(booking.startTime < :endTime AND booking.endTime > :startTime)',
          { startTime: start, endTime: end },
        )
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
        status: BookingStatus.PENDING,
      });

      await queryRunner.manager.save(booking);
      await queryRunner.commitTransaction();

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

    // Validate times
    const start = new Date(startTime);
    const end = new Date(endTime);

    if (start >= end) {
      throw new BadRequestException('End time must be after start time');
    }

    if (start < new Date()) {
      throw new BadRequestException('Cannot book in the past');
    }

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
          .andWhere(
            '(booking.startTime < :endTime AND booking.endTime > :startTime)',
            { startTime: weekStart, endTime: weekEnd },
          )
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

    // Role-based filtering
    if (userRole === UserRole.STUDENT) {
      queryBuilder.where('booking.userId = :userId', { userId });
    }

    // Filters
    if (status) {
      queryBuilder.andWhere('booking.status = :status', { status });
    }
    if (facilityId) {
      queryBuilder.andWhere('booking.facilityId = :facilityId', { facilityId });
    }
    if (filterUserId) {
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

  async findOne(id: string) {
    const booking = await this.bookingRepository.findOne({
      where: { id },
      relations: { user: true, facility: true },
    });

    if (!booking) {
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

    booking.status = BookingStatus.APPROVED;
    booking.approvedById = userId;

    await this.bookingRepository.save(booking);

    return this.findOne(id);
  }

  async reject(id: string, rejectDto: RejectBookingDto, userId: string) {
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

    return this.findOne(id);
  }

  async cancel(id: string, userId: string, userRole: UserRole) {
    const booking = await this.bookingRepository.findOne({ where: { id } });

    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    // Students can only cancel their own bookings
    if (userRole === UserRole.STUDENT && booking.userId !== userId) {
      throw new ForbiddenException('You can only cancel your own bookings');
    }

    if (
      ![BookingStatus.PENDING, BookingStatus.APPROVED].includes(booking.status)
    ) {
      throw new BadRequestException('Booking cannot be cancelled');
    }

    booking.status = BookingStatus.CANCELLED;
    await this.bookingRepository.save(booking);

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

    // Students can only reschedule their own bookings
    if (userRole === UserRole.STUDENT && booking.userId !== userId) {
      throw new ForbiddenException('You can only reschedule your own bookings');
    }

    if (booking.status !== BookingStatus.PENDING) {
      throw new BadRequestException('Only pending bookings can be rescheduled');
    }

    const newStart = new Date(rescheduleDto.startTime);
    const newEnd = new Date(rescheduleDto.endTime);

    if (newStart >= newEnd) {
      throw new BadRequestException('End time must be after start time');
    }

    if (newStart < new Date()) {
      throw new BadRequestException('Cannot reschedule to the past');
    }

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
        .andWhere(
          '(booking.startTime < :endTime AND booking.endTime > :startTime)',
          { startTime: newStart, endTime: newEnd },
        )
        .getMany();

      if (conflicts.length > 0) {
        throw new ConflictException(
          'Facility is already booked at the new time',
        );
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

  async getCalendar(facilityId: string, startDate: string, endDate: string) {
    const bookings = await this.bookingRepository.find({
      where: {
        facilityId,
        startTime: Between(new Date(startDate), new Date(endDate)),
        status: In([BookingStatus.PENDING, BookingStatus.APPROVED]),
      },
      relations: { user: true },
      order: { startTime: 'ASC' as const },
    });

    // Format for FullCalendar
    return bookings.map((booking) => ({
      id: booking.id,
      title: booking.purpose || `Booking by ${booking.user.name}`,
      start: booking.startTime,
      end: booking.endTime,
      color: booking.status === BookingStatus.APPROVED ? '#28a745' : '#ffc107',
      extendedProps: {
        status: booking.status,
        userId: booking.userId,
        userName: booking.user.name,
      },
    }));
  }

  async checkAvailability(
    facilityId: string,
    startTime: string,
    endTime: string,
  ) {
    const start = new Date(startTime);
    const end = new Date(endTime);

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

import { In } from 'typeorm';
