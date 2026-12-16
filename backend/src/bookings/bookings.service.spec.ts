import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ConflictException, BadRequestException } from '@nestjs/common';
import { BookingsService } from './bookings.service';
import { Booking } from '../database/entities/booking.entity';
import { Facility } from '../database/entities/facility.entity';
import { User } from '../database/entities/user.entity';
import { BookingStatus } from '../common/enums';
import { DataSource } from 'typeorm';
import { AiService } from '../ai/ai.service';
import { NotificationsService } from '../notifications/notifications.service';

// Bookings must be in the future and within the advance-booking window.
const BASE = new Date(Date.now() + 7 * 86_400_000);
BASE.setUTCHours(0, 0, 0, 0);
const at = (hour: number) => new Date(BASE.getTime() + hour * 3_600_000).toISOString();

const mockAiService = {
  reviewContent: jest.fn().mockResolvedValue({ decision: 'APPROVE', score: 0, note: 'No spam signals detected' }),
};

describe('BookingsService', () => {
  let service: BookingsService;
  let bookingRepository: any;
  let dataSource: any;

  const mockBookingRepository = {
    create: jest.fn(),
    save: jest.fn(),
    findOne: jest.fn(),
    find: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  const mockFacilityRepository = {
    findOne: jest.fn(),
  };

  const mockUserRepository = {
    findOne: jest.fn(),
  };

  const mockQueryRunner = {
    connect: jest.fn(),
    startTransaction: jest.fn(),
    commitTransaction: jest.fn(),
    rollbackTransaction: jest.fn(),
    release: jest.fn(),
    manager: {
      save: jest.fn(),
      createQueryBuilder: jest.fn(),
    },
  };

  const mockDataSource = {
    createQueryRunner: jest.fn(() => mockQueryRunner),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BookingsService,
        {
          provide: getRepositoryToken(Booking),
          useValue: mockBookingRepository,
        },
        {
          provide: getRepositoryToken(Facility),
          useValue: mockFacilityRepository,
        },
        {
          provide: getRepositoryToken(User),
          useValue: mockUserRepository,
        },
        {
          provide: DataSource,
          useValue: mockDataSource,
        },
        {
          provide: NotificationsService,
          useValue: { notifyUser: jest.fn(), notifyRoles: jest.fn() },
        },
        {
          provide: AiService,
          useValue: mockAiService,
        },
      ],
    }).compile();

    service = module.get<BookingsService>(BookingsService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should throw BadRequestException if end time before start time', async () => {
      const dto = {
        facilityId: 'facility-id',
        startTime: at(12),
        endTime: at(10),
        purpose: 'Test',
      };

      await expect(service.create(dto, 'user-id')).rejects.toThrow(BadRequestException);
    });

    it('should throw ConflictException if facility already booked', async () => {
      const dto = {
        facilityId: 'facility-id',
        startTime: at(10),
        endTime: at(12),
        purpose: 'Test',
      };

      mockFacilityRepository.findOne.mockResolvedValue({
        id: 'facility-id',
        isAvailable: true,
      });

      // Mock existing conflict
      const mockQueryBuilder = {
        setLock: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([
          {
            id: 'existing-booking',
            startTime: new Date(at(11)),
            endTime: new Date(at(13)),
          },
        ]),
      };

      mockQueryRunner.manager.createQueryBuilder.mockReturnValue(mockQueryBuilder);

      await expect(service.create(dto, 'user-id')).rejects.toThrow(ConflictException);
    });

    it('should create booking successfully if no conflict', async () => {
      const dto = {
        facilityId: 'facility-id',
        startTime: at(10),
        endTime: at(12),
        purpose: 'Test',
      };

      mockFacilityRepository.findOne.mockResolvedValue({
        id: 'facility-id',
        isAvailable: true,
      });

      // No conflicts
      const mockQueryBuilder = {
        setLock: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([]),
      };

      mockQueryRunner.manager.createQueryBuilder.mockReturnValue(mockQueryBuilder);

      mockBookingRepository.create.mockReturnValue({
        id: 'booking-id',
        ...dto,
        status: BookingStatus.PENDING,
      });

      mockBookingRepository.findOne.mockResolvedValue({
        id: 'booking-id',
        ...dto,
        status: BookingStatus.PENDING,
      });

      const result = await service.create(dto, 'user-id');

      expect(mockQueryRunner.commitTransaction).toHaveBeenCalled();
      expect(result).toHaveProperty('id');
    });

    it('confirms a clean booking itself and holds a spammy one for an admin', async () => {
      const start = new Date(Date.now() + 86_400_000);
      start.setHours(10, 0, 0, 0);
      const dto = {
        facilityId: 'facility-id',
        startTime: start.toISOString(),
        endTime: new Date(start.getTime() + 3_600_000).toISOString(),
        purpose: 'Study group',
      };
      mockFacilityRepository.findOne.mockResolvedValue({ id: 'facility-id', name: 'Room A', isAvailable: true });
      mockQueryRunner.manager.createQueryBuilder.mockReturnValue({
        setLock: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([]),
      });
      mockBookingRepository.create.mockImplementation((b) => ({ id: 'booking-id', ...b }));
      mockBookingRepository.findOne.mockResolvedValue({ id: 'booking-id' });

      await service.create(dto, 'user-id');
      expect(mockBookingRepository.create).toHaveBeenLastCalledWith(
        expect.objectContaining({ status: BookingStatus.APPROVED }),
      );

      mockAiService.reviewContent.mockResolvedValueOnce({
        decision: 'SPAM',
        score: 0.8,
        note: 'Flagged as spam (promotion)',
      });
      await service.create(dto, 'user-id');
      expect(mockBookingRepository.create).toHaveBeenLastCalledWith(
        expect.objectContaining({ status: BookingStatus.PENDING }),
      );
    });
  });

  describe('checkAvailability', () => {
    it('should return available true if no conflicts', async () => {
      const mockQueryBuilder = {
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([]),
      };

      mockBookingRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);

      const result = await service.checkAvailability('facility-id', at(10), at(12));

      expect(result.available).toBe(true);
      expect(result.conflicts).toHaveLength(0);
    });

    it('should return available false with conflicts', async () => {
      const mockQueryBuilder = {
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([
          {
            id: 'conflict-id',
            startTime: new Date(at(11)),
            endTime: new Date(at(13)),
            status: BookingStatus.APPROVED,
          },
        ]),
      };

      mockBookingRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);

      const result = await service.checkAvailability('facility-id', at(10), at(12));

      expect(result.available).toBe(false);
      expect(result.conflicts).toHaveLength(1);
    });
  });
});
