import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Announcement } from '../database/entities/announcement.entity';
import { UserRole } from '../common/enums';
import { CreateAnnouncementDto, QueryAnnouncementsDto } from './dto';

@Injectable()
export class AnnouncementsService {
  constructor(
    @InjectRepository(Announcement)
    private readonly announcementRepository: Repository<Announcement>,
  ) {}

  async create(dto: CreateAnnouncementDto, userId: string) {
    const announcement = this.announcementRepository.create({
      ...dto,
      createdById: userId,
      isActive: dto.isActive ?? true,
    });
    await this.announcementRepository.save(announcement);
    return this.findOne(announcement.id);
  }

  async findAll(
    query: QueryAnnouncementsDto,
    userRole?: UserRole,
    userDepartmentId?: string,
  ) {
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

    if (isActive !== undefined) {
      qb.andWhere('announcement.isActive = :isActive', { isActive });
    } else {
      qb.andWhere('announcement.isActive = true');
    }

    if (targetRole) {
      qb.andWhere(
        '(announcement.targetRole = :targetRole OR announcement.targetRole IS NULL)',
        { targetRole },
      );
    } else if (userRole) {
      // Show announcements targeted at user's role or everyone
      qb.andWhere(
        '(announcement.targetRole = :userRole OR announcement.targetRole IS NULL)',
        { userRole },
      );
    }

    if (targetDepartmentId) {
      qb.andWhere(
        '(announcement.targetDepartmentId = :targetDepartmentId OR announcement.targetDepartmentId IS NULL)',
        { targetDepartmentId },
      );
    } else if (userDepartmentId) {
      qb.andWhere(
        '(announcement.targetDepartmentId = :userDepartmentId OR announcement.targetDepartmentId IS NULL)',
        { userDepartmentId },
      );
    }

    const allowedSort = ['createdAt', 'title'];
    const sortField = allowedSort.includes(sortBy) ? sortBy : 'createdAt';
    qb.orderBy(
      `announcement.${sortField}`,
      sortOrder === 'ASC' ? 'ASC' : 'DESC',
    );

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

  async findOne(id: string) {
    const announcement = await this.announcementRepository.findOne({
      where: { id },
      relations: { createdBy: true },
    });

    if (!announcement) {
      throw new NotFoundException('Announcement not found');
    }

    return announcement;
  }

  async remove(id: string) {
    const announcement = await this.findOne(id);
    await this.announcementRepository.remove(announcement);
    return { message: 'Announcement deleted successfully' };
  }
}
