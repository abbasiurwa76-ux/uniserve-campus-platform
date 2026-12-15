import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Announcement } from '../database/entities/announcement.entity';
import { UserRole } from '../common/enums';
import { AuthUser } from '../common/types/auth-user';
import { NotificationsService } from '../notifications/notifications.service';
import { CreateAnnouncementDto, QueryAnnouncementsDto } from './dto';

@Injectable()
export class AnnouncementsService {
  constructor(
    @InjectRepository(Announcement)
    private readonly announcementRepository: Repository<Announcement>,
    private readonly notifications: NotificationsService,
  ) {}

  /**
   * Admins broadcast to anyone. Department officers can only post to their own
   * department (their department dashboard's broadcast channel).
   */
  async create(dto: CreateAnnouncementDto, user: AuthUser) {
    if (user.role === UserRole.DEPARTMENT_OFFICER) {
      if (!user.departmentId) {
        throw new ForbiddenException('You are not assigned to a department');
      }
      if (dto.targetDepartmentId && dto.targetDepartmentId !== user.departmentId) {
        throw new ForbiddenException('Officers can only announce to their own department');
      }
      dto.targetDepartmentId = user.departmentId;
    }

    const announcement = this.announcementRepository.create({
      ...dto,
      createdById: user.id,
      isActive: dto.isActive ?? true,
    });
    await this.announcementRepository.save(announcement);

    if (announcement.isActive) {
      await this.notifications.notifyAudience(
        { role: dto.targetRole, departmentId: dto.targetDepartmentId },
        {
          title: `Announcement: ${dto.title}`,
          message: dto.content.slice(0, 200),
          type: 'INFO',
          relatedEntityType: 'Announcement',
          relatedEntityId: announcement.id,
        },
        user.id,
      );
    }
    return this.findOne(announcement.id);
  }

  async findAll(query: QueryAnnouncementsDto, userRole?: UserRole, userDepartmentId?: string) {
    const {
      page = 1,
      limit = 10,
      targetRole,
      targetDepartmentId,
      isActive,
      sortBy = 'createdAt',
      sortOrder = 'DESC',
    } = query;

    const qb = this.announcementRepository
      .createQueryBuilder('announcement')
      .leftJoinAndSelect('announcement.createdBy', 'createdBy');

    if (isActive !== undefined && userRole === UserRole.ADMIN) {
      qb.andWhere('announcement.isActive = :isActive', { isActive });
    } else {
      qb.andWhere('announcement.isActive = true');
    }

    if (userRole === UserRole.ADMIN && targetRole) {
      qb.andWhere('(announcement.targetRole = :targetRole OR announcement.targetRole IS NULL)', {
        targetRole,
      });
    } else if (userRole && userRole !== UserRole.ADMIN) {
      // Show announcements targeted at user's role or everyone
      qb.andWhere('(announcement.targetRole = :userRole OR announcement.targetRole IS NULL)', {
        userRole,
      });
    }

    if (userRole === UserRole.ADMIN && targetDepartmentId) {
      qb.andWhere(
        '(announcement.targetDepartmentId = :targetDepartmentId OR announcement.targetDepartmentId IS NULL)',
        { targetDepartmentId },
      );
    } else if (userRole !== UserRole.ADMIN) {
      if (userDepartmentId) {
        qb.andWhere(
          '(announcement.targetDepartmentId = :userDepartmentId OR announcement.targetDepartmentId IS NULL)',
          { userDepartmentId },
        );
      } else {
        qb.andWhere('announcement.targetDepartmentId IS NULL');
      }
    }

    const allowedSort = ['createdAt', 'title'];
    const sortField = allowedSort.includes(sortBy) ? sortBy : 'createdAt';
    qb.orderBy(`announcement.${sortField}`, sortOrder === 'ASC' ? 'ASC' : 'DESC');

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

  async findOne(id: string, user?: AuthUser) {
    const announcement = await this.announcementRepository.findOne({
      where: { id },
      relations: { createdBy: true },
    });

    const visible =
      !!announcement &&
      (!user ||
        user.role === UserRole.ADMIN ||
        announcement.createdById === user.id ||
        (announcement.isActive &&
          (!announcement.targetRole || announcement.targetRole === user.role) &&
          (!announcement.targetDepartmentId ||
            announcement.targetDepartmentId === user.departmentId)));

    if (!announcement || !visible) {
      throw new NotFoundException('Announcement not found');
    }

    return announcement;
  }

  async remove(id: string, user: AuthUser) {
    const announcement = await this.findOne(id);
    if (user.role !== UserRole.ADMIN && announcement.createdById !== user.id) {
      throw new ForbiddenException('You can only delete your own announcements');
    }
    await this.announcementRepository.remove(announcement);
    return { message: 'Announcement deleted successfully' };
  }
}
