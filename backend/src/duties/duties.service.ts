import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { OfficerDuty, DutyStatus } from '../database/entities/officer-duty.entity';
import { User } from '../database/entities/user.entity';
import { Priority, UserRole } from '../common/enums';
import { NotificationsService } from '../notifications/notifications.service';
import type { AuthUser } from '../common/types/auth-user';
import { CreateDutyDto, QueryDutiesDto, UpdateDutyStatusDto } from './dto';

const fmt = (d: Date) =>
  d.toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

@Injectable()
export class DutiesService {
  constructor(
    @InjectRepository(OfficerDuty) private readonly duties: Repository<OfficerDuty>,
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly notifications: NotificationsService,
  ) {}

  /** Officers an admin or faculty member can assign work to, with their open load. */
  async officers() {
    const officers = await this.users.find({
      where: { role: UserRole.DEPARTMENT_OFFICER, isActive: true },
      relations: { department: true },
      order: { name: 'ASC' },
    });
    const load = await this.duties
      .createQueryBuilder('d')
      .select('d.assignedToId', 'id')
      .addSelect('COUNT(*)', 'open')
      .where('d.status IN (:...open)', { open: [DutyStatus.ASSIGNED, DutyStatus.IN_PROGRESS] })
      .groupBy('d.assignedToId')
      .getRawMany<{ id: string; open: string }>();
    const openById = new Map(load.map((l) => [l.id, Number(l.open)]));
    return officers.map((o) => ({
      id: o.id,
      name: o.name,
      email: o.email,
      department: o.department ? { id: o.department.id, name: o.department.name } : null,
      openDuties: openById.get(o.id) ?? 0,
    }));
  }

  async create(dto: CreateDutyDto, user: AuthUser) {
    const officer = await this.users.findOne({
      where: { id: dto.assignedToId, role: UserRole.DEPARTMENT_OFFICER, isActive: true },
    });
    if (!officer) throw new BadRequestException('Pick an active department officer');

    let dueAt: Date | null = null;
    if (dto.dueAt) {
      dueAt = new Date(dto.dueAt);
      if (dueAt.getTime() < Date.now() - 60_000) {
        throw new BadRequestException('Due date must be in the future');
      }
    }

    const duty = await this.duties.save(
      this.duties.create({
        title: dto.title,
        details: dto.details || null,
        priority: dto.priority ?? Priority.MEDIUM,
        dueAt,
        assignedToId: officer.id,
        assignedById: user.id,
      }),
    );

    await this.notifications.notifyUser(officer.id, {
      title: 'New duty assigned',
      message: `${user.name}: "${duty.title}"${dueAt ? `, due ${fmt(dueAt)}` : ''}.`,
      type: 'ACTION',
      relatedEntityType: 'duty',
      relatedEntityId: duty.id,
    });
    return this.findOne(duty.id);
  }

  /** Officers see their own duties, faculty what they assigned, admins everything. */
  async list(query: QueryDutiesDto, user: AuthUser) {
    const qb = this.duties
      .createQueryBuilder('d')
      .leftJoin('d.assignedTo', 'to')
      .addSelect(['to.id', 'to.name', 'to.email'])
      .leftJoin('to.department', 'dept')
      .addSelect(['dept.id', 'dept.name'])
      .leftJoin('d.assignedBy', 'by')
      .addSelect(['by.id', 'by.name', 'by.role']);

    if (user.role === UserRole.DEPARTMENT_OFFICER) {
      qb.where('d.assignedToId = :uid', { uid: user.id });
    } else if (user.role === UserRole.FACULTY) {
      qb.where('d.assignedById = :uid', { uid: user.id });
    }
    if (query.status) qb.andWhere('d.status = :status', { status: query.status });

    // Open work first, soonest due first.
    qb.addSelect(
      `CASE d.status WHEN 'IN_PROGRESS' THEN 0 WHEN 'ASSIGNED' THEN 1 ELSE 2 END`,
      'open_rank',
    )
      .orderBy('open_rank', 'ASC')
      .addOrderBy('d.dueAt', 'ASC', 'NULLS LAST')
      .addOrderBy('d.createdAt', 'DESC')
      .limit(200); // all joins are many-to-one, so a plain LIMIT is safe
    return qb.getMany();
  }

  async updateStatus(id: string, dto: UpdateDutyStatusDto, user: AuthUser) {
    const duty = await this.findOne(id);
    if (duty.assignedToId !== user.id) {
      throw new ForbiddenException('Only the officer it was assigned to can update it');
    }
    if (duty.status === DutyStatus.DONE || duty.status === DutyStatus.CANCELLED) {
      throw new BadRequestException(`This duty is already ${duty.status.toLowerCase()}`);
    }
    if (dto.status === DutyStatus.IN_PROGRESS && duty.status === DutyStatus.IN_PROGRESS) {
      throw new BadRequestException('Already in progress');
    }

    duty.status = dto.status;
    if (dto.note) duty.officerNote = dto.note;
    if (dto.status === DutyStatus.IN_PROGRESS) duty.startedAt = new Date();
    if (dto.status === DutyStatus.DONE) {
      duty.completedAt = new Date();
      duty.startedAt ??= duty.completedAt;
    }
    await this.duties.save(duty);

    await this.notifications.notifyUser(duty.assignedById, {
      title: dto.status === DutyStatus.DONE ? 'Duty completed' : 'Duty started',
      message: `${user.name} ${dto.status === DutyStatus.DONE ? 'finished' : 'started'} "${duty.title}".${dto.note ? ` Note: ${dto.note}` : ''}`,
      type: dto.status === DutyStatus.DONE ? 'SUCCESS' : 'INFO',
      relatedEntityType: 'duty',
      relatedEntityId: duty.id,
    });
    return this.findOne(id);
  }

  async cancel(id: string, user: AuthUser) {
    const duty = await this.findOne(id);
    if (user.role !== UserRole.ADMIN && duty.assignedById !== user.id) {
      throw new ForbiddenException('Only whoever assigned it, or an admin, can cancel it');
    }
    if (duty.status === DutyStatus.DONE || duty.status === DutyStatus.CANCELLED) {
      throw new BadRequestException(`This duty is already ${duty.status.toLowerCase()}`);
    }
    duty.status = DutyStatus.CANCELLED;
    await this.duties.save(duty);
    await this.notifications.notifyUser(duty.assignedToId, {
      title: 'Duty cancelled',
      message: `"${duty.title}" was cancelled by ${user.name}. No further action needed.`,
      type: 'INFO',
      relatedEntityType: 'duty',
      relatedEntityId: duty.id,
    });
    return this.findOne(id);
  }

  private async findOne(id: string) {
    const duty = await this.duties
      .createQueryBuilder('d')
      .leftJoin('d.assignedTo', 'to')
      .addSelect(['to.id', 'to.name', 'to.email'])
      .leftJoin('to.department', 'dept')
      .addSelect(['dept.id', 'dept.name'])
      .leftJoin('d.assignedBy', 'by')
      .addSelect(['by.id', 'by.name', 'by.role'])
      .where('d.id = :id', { id })
      .getOne();
    if (!duty) throw new NotFoundException('Duty not found');
    return duty;
  }
}
