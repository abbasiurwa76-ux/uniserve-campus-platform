import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { ComplaintsService } from './complaints.service';
import { Complaint } from '../database/entities/complaint.entity';
import { ComplaintComment } from '../database/entities/complaint-comment.entity';
import { ComplaintStatusHistory } from '../database/entities/complaint-status-history.entity';
import { Attachment } from '../database/entities/attachment.entity';
import { User } from '../database/entities/user.entity';
import { Department } from '../database/entities/department.entity';
import { AiService } from '../ai/ai.service';
import { NotificationsService } from '../notifications/notifications.service';
import { ComplaintStatus, Priority, UserRole } from '../common/enums';
import { AuthUser } from '../common/types/auth-user';

const IT = 'dept-it';
const MAINT = 'dept-maint';

const student: AuthUser = {
  id: 'stu-1',
  email: 's@x.edu',
  name: 'Student',
  role: UserRole.STUDENT,
  departmentId: null,
};
const otherStudent: AuthUser = { ...student, id: 'stu-2' };
const faculty: AuthUser = { ...student, id: 'fac-1', role: UserRole.FACULTY };
const itOfficer: AuthUser = {
  id: 'off-it',
  email: 'o@x.edu',
  name: 'IT Officer',
  role: UserRole.DEPARTMENT_OFFICER,
  departmentId: IT,
};
const maintOfficer: AuthUser = { ...itOfficer, id: 'off-m', departmentId: MAINT };
const admin: AuthUser = {
  id: 'adm',
  email: 'a@x.edu',
  name: 'Admin',
  role: UserRole.ADMIN,
  departmentId: null,
};

const makeComplaint = (over: Partial<Complaint> = {}) =>
  ({
    id: 'c1',
    title: 'WiFi down in lab 3',
    description: 'The WiFi in computer lab 3 has been down since morning.',
    status: ComplaintStatus.SUBMITTED,
    priority: Priority.MEDIUM,
    submittedById: student.id,
    departmentId: IT,
    assignedToId: null,
    comments: [],
    statusHistory: [],
    attachments: [],
    ...over,
  }) as unknown as Complaint;

describe('ComplaintsService', () => {
  let service: ComplaintsService;
  let stored: Complaint | null;

  const complaintRepository = {
    findOne: jest.fn(async ({ where }: { where?: { submittedById?: string } } = {}) =>
      stored && (!where?.submittedById || where.submittedById === stored.submittedById)
        ? { ...stored, comments: [...(stored.comments ?? [])] }
        : null,
    ),
    create: jest.fn((c) => c),
    save: jest.fn(async (c) => c),
    createQueryBuilder: jest.fn(),
  };
  const userRepository = { findOne: jest.fn() };
  const departmentRepository = { findOne: jest.fn() };
  const manager = {
    save: jest.fn(async (e) => e),
    create: jest.fn((_t, e) => e),
  };
  const dataSource = { transaction: jest.fn(async (cb) => cb(manager)) };
  const notifications = {
    notifyUser: jest.fn(),
    notifyUsers: jest.fn(),
    notifyDepartment: jest.fn(),
    notifyRoles: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    stored = makeComplaint();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ComplaintsService,
        { provide: getRepositoryToken(Complaint), useValue: complaintRepository },
        {
          provide: getRepositoryToken(ComplaintComment),
          useValue: { create: jest.fn(), save: jest.fn() },
        },
        { provide: getRepositoryToken(ComplaintStatusHistory), useValue: { create: jest.fn() } },
        {
          provide: getRepositoryToken(Attachment),
          useValue: { create: jest.fn(), save: jest.fn() },
        },
        { provide: getRepositoryToken(User), useValue: userRepository },
        { provide: getRepositoryToken(Department), useValue: departmentRepository },
        { provide: DataSource, useValue: dataSource },
        {
          provide: AiService,
          useValue: { classifyComplaint: jest.fn(), detectDuplicate: jest.fn() },
        },
        { provide: NotificationsService, useValue: notifications },
      ],
    }).compile();

    service = module.get(ComplaintsService);
  });

  describe('findOne (object-level access control)', () => {
    it('lets the submitter view their complaint', async () => {
      await expect(service.findOne('c1', student)).resolves.toMatchObject({ id: 'c1' });
    });

    it("returns 404 for another student's complaint (no IDOR)", async () => {
      await expect(service.findOne('c1', otherStudent)).rejects.toBeInstanceOf(NotFoundException);
    });

    it('does not give faculty access to all complaints', async () => {
      await expect(service.findOne('c1', faculty)).rejects.toBeInstanceOf(NotFoundException);
    });

    it("lets an officer view their department's complaints only", async () => {
      await expect(service.findOne('c1', itOfficer)).resolves.toBeDefined();
      await expect(service.findOne('c1', maintOfficer)).rejects.toBeInstanceOf(NotFoundException);
    });

    it('hides internal comments from students', async () => {
      stored = makeComplaint({
        comments: [
          { id: 'a', isInternal: false },
          { id: 'b', isInternal: true },
        ] as never,
      });
      const result = await service.findOne('c1', student);
      expect(result.comments.map((c) => c.id)).toEqual(['a']);
    });

    it('returns 404 for a missing complaint', async () => {
      stored = null;
      await expect(service.findOne('missing', admin)).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('updateStatus (workflow)', () => {
    it('allows a valid transition and notifies the submitter', async () => {
      stored = makeComplaint({ status: ComplaintStatus.ASSIGNED, assignedToId: itOfficer.id });
      await service.updateStatus('c1', { status: ComplaintStatus.IN_PROGRESS }, itOfficer);
      expect(manager.save).toHaveBeenCalledWith(
        expect.objectContaining({ status: ComplaintStatus.IN_PROGRESS }),
      );
      expect(notifications.notifyUser).toHaveBeenCalledWith(student.id, expect.anything());
    });

    it('rejects an invalid transition with 422', async () => {
      await expect(
        service.updateStatus('c1', { status: ComplaintStatus.CLOSED }, itOfficer),
      ).rejects.toBeInstanceOf(UnprocessableEntityException);
    });

    it('requires a reason to reject', async () => {
      await expect(
        service.updateStatus('c1', { status: ComplaintStatus.REJECTED }, itOfficer),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('forbids an officer from another department', async () => {
      await expect(
        service.updateStatus('c1', { status: ComplaintStatus.IN_PROGRESS }, maintOfficer),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('forbids students', async () => {
      await expect(
        service.updateStatus('c1', { status: ComplaintStatus.IN_PROGRESS }, student),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });
  });

  describe('assign', () => {
    it('assigns an active officer of the same department', async () => {
      userRepository.findOne.mockResolvedValue({
        id: 'off-it-2',
        name: 'Colleague',
        role: UserRole.DEPARTMENT_OFFICER,
        isActive: true,
        departmentId: IT,
      });
      await service.assign('c1', { officerId: 'off-it-2' }, itOfficer);
      expect(manager.save).toHaveBeenCalledWith(
        expect.objectContaining({ assignedToId: 'off-it-2', status: ComplaintStatus.ASSIGNED }),
      );
      expect(notifications.notifyUser).toHaveBeenCalledWith('off-it-2', expect.anything());
    });

    it('refuses officers from another department', async () => {
      userRepository.findOne.mockResolvedValue({
        id: 'off-m',
        role: UserRole.DEPARTMENT_OFFICER,
        isActive: true,
        departmentId: MAINT,
      });
      await expect(service.assign('c1', { officerId: 'off-m' }, admin)).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('refuses students as assignees', async () => {
      userRepository.findOne.mockResolvedValue({
        id: 'stu-2',
        role: UserRole.STUDENT,
        isActive: true,
      });
      await expect(service.assign('c1', { officerId: 'stu-2' }, admin)).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });
  });

  describe('submitFeedback / reopen (student side)', () => {
    it('only the submitter can rate a resolved complaint', async () => {
      stored = makeComplaint({ status: ComplaintStatus.RESOLVED });
      await expect(
        service.submitFeedback('c1', { rating: 5, feedback: 'Fixed quickly' }, otherStudent),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('cannot rate a complaint that is not resolved', async () => {
      await expect(service.submitFeedback('c1', { rating: 4 }, student)).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });
  });
});
