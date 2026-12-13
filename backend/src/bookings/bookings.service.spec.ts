import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ConflictException, BadRequestException } from '@nestjs/common';
import { BookingsService } from './bookings.service';
import { Booking } from '../database/entities/booking.entity';
import { Facility } from '../database/entities/facility.entity';
import { User } from '../database/entities/user.entity';
import { BookingStatus } from '../common/enums';
import { DataSource } from 'typeorm';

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
        startTime: '2026-12-15T12:00:00Z',
        endTime: '2026-12-15T10:00:00Z',
        purpose: 'Test',
      };

      await expect(service.create(dto, 'user-id')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw ConflictException if facility already booked', async () => {
      const dto = {
        facilityId: 'facility-id',
        startTime: '2027-12-15T10:00:00Z',
        endTime: '2027-12-15T12:00:00Z',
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
            startTime: new Date('2027-12-15T11:00:00Z'),
            endTime: new Date('2027-12-15T13:00:00Z'),
          },
        ]),
      };

      mockQueryRunner.manager.createQueryBuilder.mockReturnValue(
        mockQueryBuilder,
      );

      await expect(service.create(dto, 'user-id')).rejects.toThrow(
        ConflictException,
      );
    });

    it('should create booking successfully if no conflict', async () => {
      const dto = {
        facilityId: 'facility-id',
        startTime: '2027-12-15T10:00:00Z',
        endTime: '2027-12-15T12:00:00Z',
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

      mockQueryRunner.manager.createQueryBuilder.mockReturnValue(
        mockQueryBuilder,
      );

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
  });

  describe('checkAvailability', () => {
    it('should return available true if no conflicts', async () => {
      const mockQueryBuilder = {
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([]),
      };

      mockBookingRepository.createQueryBuilder.mockReturnValue(
        mockQueryBuilder,
      );

      const result = await service.checkAvailability(
        'facility-id',
        '2027-12-15T10:00:00Z',
        '2027-12-15T12:00:00Z',
      );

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
            startTime: new Date('2027-12-15T11:00:00Z'),
            endTime: new Date('2027-12-15T13:00:00Z'),
            status: BookingStatus.APPROVED,
          },
        ]),
      };

      mockBookingRepository.createQueryBuilder.mockReturnValue(
        mockQueryBuilder,
      );

      const result = await service.checkAvailability(
        'facility-id',
        '2027-12-15T10:00:00Z',
        '2027-12-15T12:00:00Z',
      );

      expect(result.available).toBe(false);
      expect(result.conflicts).toHaveLength(1);
    });
  });
});
