import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Notification } from '../database/entities/notification.entity';
import { User } from '../database/entities/user.entity';
import { Department } from '../database/entities/department.entity';
import { DepartmentCode, UserRole } from '../common/enums';
import { QueryNotificationsDto } from './dto';

export type NotificationType = 'INFO' | 'SUCCESS' | 'WARNING' | 'ACTION';

export interface NotificationPayload {
  title: string;
  message: string;
  type?: NotificationType;
  relatedEntityType?: string;
  relatedEntityId?: string;
}

/**
 * Central notification dispatcher. Feature services call these helpers when a
 * workflow event happens (complaint routed, booking approved, ...). Failures are
 * logged and swallowed: a notification problem must never roll back the
 * business operation that triggered it.
 */
@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    @InjectRepository(Notification)
    private readonly notificationRepository: Repository<Notification>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Department)
    private readonly departmentRepository: Repository<Department>,
  ) {}

  // ---------------------------------------------------------------- reading

  async findMyNotifications(userId: string, query: QueryNotificationsDto) {
    const { page = 1, limit = 10, isRead, sortOrder = 'DESC' } = query;

    const qb = this.notificationRepository
      .createQueryBuilder('notification')
      .where('notification.userId = :userId', { userId });

    if (isRead !== undefined) {
      qb.andWhere('notification.isRead = :isRead', { isRead });
    }

    qb.orderBy('notification.createdAt', sortOrder === 'ASC' ? 'ASC' : 'DESC');

    const [data, total] = await qb
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    const unreadCount = await this.countUnread(userId);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
        unreadCount,
      },
    };
  }

  countUnread(userId: string) {
    return this.notificationRepository.count({ where: { userId, isRead: false } });
  }

  async markAsRead(id: string, userId: string) {
    // Scoping the lookup to the owner means another user's id is simply "not found"
    // (no information leak about which notification ids exist).
    const notification = await this.notificationRepository.findOne({
      where: { id, userId },
    });

    if (!notification) {
      throw new NotFoundException('Notification not found');
    }

    notification.isRead = true;
    await this.notificationRepository.save(notification);
    return notification;
  }

  async markAllAsRead(userId: string) {
    await this.notificationRepository.update({ userId, isRead: false }, { isRead: true });
    return { message: 'All notifications marked as read' };
  }

  // ---------------------------------------------------------------- writing

  /** Notify specific users (duplicates and empty ids are ignored). */
  async notifyUsers(userIds: Array<string | null | undefined>, payload: NotificationPayload) {
    const ids = [...new Set(userIds.filter((id): id is string => !!id))];
    if (!ids.length) return;

    try {
      await this.notificationRepository.insert(
        ids.map((userId) => ({
          userId,
          title: payload.title.slice(0, 200),
          message: payload.message,
          type: payload.type ?? 'INFO',
          relatedEntityType: payload.relatedEntityType,
          relatedEntityId: payload.relatedEntityId,
        })),
      );
    } catch (error) {
      this.logger.error(`Failed to create notifications: ${(error as Error).message}`);
    }
  }

  async notifyUser(userId: string | null | undefined, payload: NotificationPayload) {
    return this.notifyUsers([userId], payload);
  }

  /** Notify every active officer of a department (by id). */
  async notifyDepartment(
    departmentId: string | null | undefined,
    payload: NotificationPayload,
    excludeUserId?: string,
  ) {
    if (!departmentId) return;
    const officers = await this.userRepository.find({
      where: { departmentId, role: UserRole.DEPARTMENT_OFFICER, isActive: true },
      select: { id: true },
    });
    return this.notifyUsers(
      officers.map((o) => o.id).filter((id) => id !== excludeUserId),
      payload,
    );
  }

  /** Notify officers of the department that owns a workflow (by code). */
  async notifyDepartmentByCode(code: DepartmentCode, payload: NotificationPayload) {
    const department = await this.departmentRepository.findOne({ where: { code } });
    return this.notifyDepartment(department?.id, payload);
  }

  /** Notify all active users with one of the given roles. */
  async notifyRoles(roles: UserRole[], payload: NotificationPayload, excludeUserId?: string) {
    const users = await this.userRepository.find({
      where: { role: In(roles), isActive: true },
      select: { id: true },
    });
    return this.notifyUsers(
      users.map((u) => u.id).filter((id) => id !== excludeUserId),
      payload,
    );
  }

  /** Fan-out used by announcements: everyone matching an optional role/department. */
  async notifyAudience(
    filter: { role?: UserRole | null; departmentId?: string | null },
    payload: NotificationPayload,
    excludeUserId?: string,
  ) {
    const where: Record<string, unknown> = { isActive: true };
    if (filter.role) where.role = filter.role;
    if (filter.departmentId) where.departmentId = filter.departmentId;

    const users = await this.userRepository.find({ where, select: { id: true } });
    return this.notifyUsers(
      users.map((u) => u.id).filter((id) => id !== excludeUserId),
      payload,
    );
  }
}
