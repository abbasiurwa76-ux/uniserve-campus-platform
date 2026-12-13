import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { PastPaper } from '../database/entities/past-paper.entity';
import { TeacherReview } from '../database/entities/teacher-review.entity';
import { MaintenanceRequest } from '../database/entities/maintenance-request.entity';
import { CampusEvent } from '../database/entities/campus-event.entity';
import { ModerationStatus } from '../common/enums';
import { RejectModerationDto } from './dto';

export type ModerationContentType =
  | 'past-paper'
  | 'teacher-review'
  | 'maintenance'
  | 'event';

export interface ModerationQueueItem {
  type: ModerationContentType;
  id: string;
  title: string;
  summary: string;
  submittedBy: { id: string; name: string; email: string } | null;
  createdAt: Date;
  moderationStatus: ModerationStatus;
  aiSpamScore: number | null;
  aiReviewNote: string | null;
}

@Injectable()
export class ModerationService {
  constructor(
    @InjectRepository(PastPaper)
    private readonly pastPaperRepository: Repository<PastPaper>,
    @InjectRepository(TeacherReview)
    private readonly teacherReviewRepository: Repository<TeacherReview>,
    @InjectRepository(MaintenanceRequest)
    private readonly maintenanceRepository: Repository<MaintenanceRequest>,
    @InjectRepository(CampusEvent)
    private readonly eventRepository: Repository<CampusEvent>,
  ) {}

  async getQueue(status?: ModerationStatus): Promise<ModerationQueueItem[]> {
    const statuses = status
      ? [status]
      : [
          ModerationStatus.PENDING,
          ModerationStatus.AI_APPROVED,
          ModerationStatus.SPAM,
        ];

    const [papers, reviews, maintenance, events] = await Promise.all([
      this.pastPaperRepository.find({
        where: { moderationStatus: In(statuses) },
        relations: { uploadedBy: true },
        order: { createdAt: 'DESC' },
      }),
      this.teacherReviewRepository.find({
        where: { moderationStatus: In(statuses) },
        relations: { student: true },
        order: { createdAt: 'DESC' },
      }),
      this.maintenanceRepository.find({
        where: { moderationStatus: In(statuses) },
        relations: { requester: true },
        order: { createdAt: 'DESC' },
      }),
      this.eventRepository.find({
        where: { moderationStatus: In(statuses) },
        relations: { createdBy: true },
        order: { createdAt: 'DESC' },
      }),
    ]);

    const items: ModerationQueueItem[] = [
      ...papers.map((p) =>
        this.toItem(
          'past-paper',
          p.id,
          p.title,
          p.description || `${p.courseCode} ${p.semester} ${p.year}`,
          p.uploadedBy,
          p.createdAt,
          p.moderationStatus,
          p.aiSpamScore,
          p.aiReviewNote,
        ),
      ),
      ...reviews.map((r) =>
        this.toItem(
          'teacher-review',
          r.id,
          `${r.teacherName} (${r.rating}/5)`,
          r.comment,
          r.student,
          r.createdAt,
          r.moderationStatus,
          r.aiSpamScore,
          r.aiReviewNote,
        ),
      ),
      ...maintenance.map((m) =>
        this.toItem(
          'maintenance',
          m.id,
          m.title,
          m.description,
          m.requester,
          m.createdAt,
          m.moderationStatus,
          m.aiSpamScore,
          m.aiReviewNote,
        ),
      ),
      ...events.map((e) =>
        this.toItem(
          'event',
          e.id,
          e.title,
          e.description,
          e.createdBy,
          e.createdAt,
          e.moderationStatus,
          e.aiSpamScore,
          e.aiReviewNote,
        ),
      ),
    ];

    return items.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  }

  async getSpam(): Promise<ModerationQueueItem[]> {
    return this.getQueue(ModerationStatus.SPAM);
  }

  async approve(
    type: ModerationContentType,
    id: string,
    adminId: string,
  ) {
    const entity = await this.findEntity(type, id);
    entity.moderationStatus = ModerationStatus.APPROVED;
    entity.reviewedById = adminId;
    entity.reviewedAt = new Date();
    entity.rejectionReason = null;
    await this.saveEntity(type, entity);
    return this.findEntity(type, id);
  }

  async reject(
    type: ModerationContentType,
    id: string,
    adminId: string,
    dto: RejectModerationDto,
  ) {
    if (!dto.reason?.trim()) {
      throw new BadRequestException('Rejection reason is required');
    }
    const entity = await this.findEntity(type, id);
    entity.moderationStatus = ModerationStatus.REJECTED;
    entity.reviewedById = adminId;
    entity.reviewedAt = new Date();
    entity.rejectionReason = dto.reason.trim();
    await this.saveEntity(type, entity);
    return this.findEntity(type, id);
  }

  private toItem(
    type: ModerationContentType,
    id: string,
    title: string,
    summary: string,
    user: { id: string; name: string; email: string } | null | undefined,
    createdAt: Date,
    moderationStatus: ModerationStatus,
    aiSpamScore: number | null,
    aiReviewNote: string | null,
  ): ModerationQueueItem {
    return {
      type,
      id,
      title,
      summary: summary?.slice(0, 280) || '',
      submittedBy: user
        ? { id: user.id, name: user.name, email: user.email }
        : null,
      createdAt,
      moderationStatus,
      aiSpamScore,
      aiReviewNote,
    };
  }

  private async findEntity(type: ModerationContentType, id: string) {
    let entity:
      | PastPaper
      | TeacherReview
      | MaintenanceRequest
      | CampusEvent
      | null = null;

    switch (type) {
      case 'past-paper':
        entity = await this.pastPaperRepository.findOne({ where: { id } });
        break;
      case 'teacher-review':
        entity = await this.teacherReviewRepository.findOne({ where: { id } });
        break;
      case 'maintenance':
        entity = await this.maintenanceRepository.findOne({ where: { id } });
        break;
      case 'event':
        entity = await this.eventRepository.findOne({ where: { id } });
        break;
      default:
        throw new BadRequestException(`Unknown moderation type: ${type}`);
    }

    if (!entity) {
      throw new NotFoundException(`${type} not found`);
    }
    return entity;
  }

  private async saveEntity(
    type: ModerationContentType,
    entity: PastPaper | TeacherReview | MaintenanceRequest | CampusEvent,
  ) {
    switch (type) {
      case 'past-paper':
        return this.pastPaperRepository.save(entity as PastPaper);
      case 'teacher-review':
        return this.teacherReviewRepository.save(entity as TeacherReview);
      case 'maintenance':
        return this.maintenanceRepository.save(entity as MaintenanceRequest);
      case 'event':
        return this.eventRepository.save(entity as CampusEvent);
    }
  }
}
