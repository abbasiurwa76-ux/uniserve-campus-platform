import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import {
  NotFoundException,
  UnprocessableEntityException,
  BadRequestException,
} from '@nestjs/common';
import { ComplaintsService } from './complaints.service';
import { Complaint } from '../database/entities/complaint.entity';
import { ComplaintComment } from '../database/entities/complaint-comment.entity';
import { ComplaintStatusHistory } from '../database/entities/complaint-status-history.entity';
import { Attachment } from '../database/entities/attachment.entity';
import { User } from '../database/entities/user.entity';
import { Department } from '../database/entities/department.entity';
import { ComplaintStatus, Priority, UserRole } from '../common/enums';
import { DataSource } from 'typeorm';

describe('ComplaintsService', () => {
  let service: ComplaintsService;
  let complaintRepository: any;
  let dataSource: any;

  const mockComplaintRepository = {
    create: jest.fn(),
    save: jest.fn(),
    findOne: jest.fn(),
    find: jest.fn(),
    count: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  const mockCommentRepository = {
    create: jest.fn(),
    save: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  const mockHistoryRepository = {
    create: jest.fn(),
  };

  const mockAttachmentRepository = {
    create: jest.fn(),
    save: jest.fn(),
  };

  const mockUserRepository = {
    findOne: jest.fn(),
  };

  const mockDepartmentRepository = {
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
    },
  };

  const mockDataSource = {
    createQueryRunner: jest.fn(() => mockQueryRunner),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ComplaintsService,
        {
          provide: getRepositoryToken(Complaint),
          useValue: mockComplaintRepository,
        },
        {
          provide: getRepositoryToken(ComplaintComment),
          useValue: mockCommentRepository,
        },
        {
          provide: getRepositoryToken(ComplaintStatusHistory),
          useValue: mockHistoryRepository,
        },
        {
          provide: getRepositoryToken(Attachment),
          useValue: mockAttachmentRepository,
        },
        {
          provide: getRepositoryToken(User),
          useValue: mockUserRepository,
        },
        {
          provide: getRepositoryToken(Department),
          useValue: mockDepartmentRepository,
        },
        {
          provide: DataSource,
          useValue: mockDataSource,
        },
      ],
    }).compile();

    service = module.get<ComplaintsService>(ComplaintsService);
    complaintRepository = module.get(getRepositoryToken(Complaint));

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findOne', () => {
    it('should return a complaint by id', async () => {
      const mockComplaint = {
        id: '1',
        title: 'Test Complaint',
        status: ComplaintStatus.SUBMITTED,
        comments: [],
        statusHistory: [],
      };

      mockComplaintRepository.findOne.mockResolvedValue(mockComplaint);

      const result = await service.findOne('1');

      expect(result).toEqual(mockComplaint);
      expect(mockComplaintRepository.findOne).toHaveBeenCalledWith({
        where: { id: '1' },
        relations: [
          'submittedBy',
          'department',
          'assignedTo',
          'attachments',
          'comments',
          'comments.user',
          'statusHistory',
          'statusHistory.changedBy',
        ],
        order: {
          comments: { createdAt: 'ASC' },
          statusHistory: { changedAt: 'DESC' },
        },
      });
    });

    it('should throw NotFoundException if complaint not found', async () => {
      mockComplaintRepository.findOne.mockResolvedValue(null);

      await expect(service.findOne('nonexistent')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should filter internal comments for students', async () => {
      const mockComplaint = {
        id: '1',
        title: 'Test',
        comments: [
          { id: '1', content: 'Public comment', isInternal: false },
          { id: '2', content: 'Internal note', isInternal: true },
        ],
      };

      mockComplaintRepository.findOne.mockResolvedValue(mockComplaint);

      const result = await service.findOne('1', 'student-id', UserRole.STUDENT);

      expect(result.comments).toHaveLength(1);
      expect(result.comments[0].isInternal).toBe(false);
    });
  });

  describe('updateStatus', () => {
    it('should throw UnprocessableEntityException for invalid transition', async () => {
      const mockComplaint = {
        id: '1',
        status: ComplaintStatus.CLOSED,
      };

      mockComplaintRepository.findOne.mockResolvedValue(mockComplaint);

      await expect(
        service.updateStatus(
          '1',
          { status: ComplaintStatus.IN_PROGRESS, notes: '' },
          'officer-id',
          UserRole.DEPARTMENT_OFFICER,
        ),
      ).rejects.toThrow(UnprocessableEntityException);
    });

    it('should allow valid status transition', async () => {
      const mockComplaint = {
        id: '1',
        status: ComplaintStatus.ASSIGNED,
      };

      mockComplaintRepository.findOne.mockResolvedValue(mockComplaint);

      // Mock transaction
      mockQueryRunner.manager.save.mockResolvedValue({
        ...mockComplaint,
        status: ComplaintStatus.IN_PROGRESS,
      });

      // Mock findOne to return updated complaint
      mockComplaintRepository.findOne.mockResolvedValueOnce(mockComplaint);
      mockComplaintRepository.findOne.mockResolvedValueOnce({
        ...mockComplaint,
        status: ComplaintStatus.IN_PROGRESS,
      });

      const result = await service.updateStatus(
        '1',
        { status: ComplaintStatus.IN_PROGRESS, notes: 'Starting work' },
        'officer-id',
        UserRole.DEPARTMENT_OFFICER,
      );

      expect(mockQueryRunner.startTransaction).toHaveBeenCalled();
      expect(mockQueryRunner.commitTransaction).toHaveBeenCalled();
    });
  });

  describe('reopen', () => {
    it('should allow reopening resolved complaint once', async () => {
      const mockComplaint = {
        id: '1',
        status: ComplaintStatus.RESOLVED,
        reopenCount: 0,
        submittedById: 'student-id',
      };

      mockComplaintRepository.findOne.mockResolvedValueOnce(mockComplaint);
      mockComplaintRepository.findOne.mockResolvedValueOnce({
        ...mockComplaint,
        status: ComplaintStatus.REOPENED,
        reopenCount: 1,
      });

      const result = await service.reopen(
        '1',
        { reason: 'Issue not fully resolved' },
        'student-id',
      );

      expect(mockQueryRunner.startTransaction).toHaveBeenCalled();
      expect(mockQueryRunner.commitTransaction).toHaveBeenCalled();
    });

    it('should throw BadRequestException if already reopened', async () => {
      const mockComplaint = {
        id: '1',
        status: ComplaintStatus.RESOLVED,
        reopenCount: 1,
        submittedById: 'student-id',
      };

      mockComplaintRepository.findOne.mockResolvedValue(mockComplaint);

      await expect(
        service.reopen(
          '1',
          { reason: 'Still not fixed' },
          'student-id',
        ),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('submitFeedback', () => {
    it('should allow feedback for resolved complaint', async () => {
      const mockComplaint = {
        id: '1',
        status: ComplaintStatus.RESOLVED,
        submittedById: 'student-id',
      };

      mockComplaintRepository.findOne.mockResolvedValue(mockComplaint);
      mockComplaintRepository.save.mockResolvedValue({
        ...mockComplaint,
        studentRating: 5,
        studentFeedback: 'Great service',
      });

      const result = await service.submitFeedback(
        '1',
        { rating: 5, feedback: 'Great service' },
        'student-id',
      );

      expect(result.studentRating).toBe(5);
    });

    it('should throw BadRequestException if complaint not resolved', async () => {
      const mockComplaint = {
        id: '1',
        status: ComplaintStatus.IN_PROGRESS,
        submittedById: 'student-id',
      };

      mockComplaintRepository.findOne.mockResolvedValue(mockComplaint);

      await expect(
        service.submitFeedback(
          '1',
          { rating: 5, feedback: 'Too early' },
          'student-id',
        ),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
