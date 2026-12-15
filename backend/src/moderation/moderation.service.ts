import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { PastPaper } from '../database/entities/past-paper.entity';
import { TeacherReview } from '../database/entities/teacher-review.entity';
import { MaintenanceRequest } from '../database/entities/maintenance-request.entity';
import { CampusEvent } from '../database/entities/campus-event.entity';
import { RidePost } from '../database/entities/ride-post.entity';
import { ModerationStatus } from '../common/enums';
import { NotificationsService } from '../notifications/notifications.service';
import { RejectModerationDto } from './dto';

export const MODERATION_TYPES = [
  'past-paper',
  'teacher-review',
  'maintenance',
  'event',
  'ride-post',
] as const;
export type ModerationContentType = (typeof MODERATION_TYPES)[number];

type ModeratedEntity = PastPaper | TeacherReview | MaintenanceRequest | CampusEvent | RidePost;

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

/** What the submitter is told, per content type. */
const LABELS: Record<ModerationContentType, { noun: string; live: string }> = {
  'past-paper': { noun: 'past paper', live: 'is now visible to all students' },
  'teacher-review': { noun: 'teacher review', live: 'is now published' },
  maintenance: { noun: 'maintenance request', live: 'has been accepted and sent to the team' },
  event: { noun: 'event', live: 'is now listed on the Events page' },
  'ride-post': { noun: 'ride-sharing post', live: 'is now on the ride-sharing board' },
};

const to12h = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};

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
    @InjectRepository(RidePost)
    private readonly rideRepository: Repository<RidePost>,
    private readonly notifications: NotificationsService,
  ) {}

  async getQueue(status?: ModerationStatus): Promise<ModerationQueueItem[]> {
    const statuses = status
      ? [status]
      : [ModerationStatus.PENDING, ModerationStatus.AI_APPROVED, ModerationStatus.SPAM];
    const where = { moderationStatus: In(statuses) };
    const order = { createdAt: 'DESC' as const };

    const [papers, reviews, maintenance, events, rides] = await Promise.all([
      this.pastPaperRepository.find({ where, relations: { uploadedBy: true }, order }),
      this.teacherReviewRepository.find({ where, relations: { student: true }, order }),
      this.maintenanceRepository.find({ where, relations: { requester: true }, order }),
      this.eventRepository.find({ where, relations: { createdBy: true }, order }),
      this.rideRepository.find({
        where: { ...where, isActive: true },
        relations: { user: true },
        order,
      }),
    ]);

    const items: ModerationQueueItem[] = [
      ...papers.map((p) =>
        this.toItem(
          'past-paper',
          p,
          p.title,
          p.description || `${p.courseCode} ${p.semester} ${p.year}`,
          p.uploadedBy,
        ),
      ),
      ...reviews.map((r) =>
        this.toItem('teacher-review', r, `${r.teacherName} (${r.rating}/5)`, r.comment, r.student),
      ),
      ...maintenance.map((m) => this.toItem('maintenance', m, m.title, m.description, m.requester)),
      ...events.map((e) => this.toItem('event', e, e.title, e.description, e.createdBy)),
      ...rides.map((r) =>
        this.toItem(
          'ride-post',
          r,
          `${r.type === 'OFFER' ? `${r.seats} seat(s) offered` : `Needs ${r.seats} seat(s)`}: ${r.fromArea} → ${r.toArea}`,
          [
            `Leaves ${to12h(r.departureTime)}${r.returnTime ? `, returns ${to12h(r.returnTime)}` : ''} · ${r.days}`,
            `Phone ${r.contactPhone}`,
            r.vehicle ? `Vehicle: ${r.vehicle}` : '',
            r.costPerMonth != null ? `PKR ${r.costPerMonth}/month` : '',
            r.notes ?? '',
          ]
            .filter(Boolean)
            .join(' · '),
          r.user,
        ),
      ),
    ];

    return items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async getSpam(): Promise<ModerationQueueItem[]> {
    return this.getQueue(ModerationStatus.SPAM);
  }

  async approve(type: ModerationContentType, id: string, adminId: string) {
    const entity = await this.findEntity(type, id);
    entity.moderationStatus = ModerationStatus.APPROVED;
    entity.reviewedById = adminId;
    entity.reviewedAt = new Date();
    entity.rejectionReason = null;
    await this.saveEntity(type, entity);

    await this.notifications.notifyUser(this.ownerOf(type, entity), {
      title: `Your ${LABELS[type].noun} was approved`,
      message: `"${this.titleOf(type, entity)}" ${LABELS[type].live}.`,
      type: 'SUCCESS',
      relatedEntityType: type,
      relatedEntityId: id,
    });
    return this.findEntity(type, id);
  }

  async reject(type: ModerationContentType, id: string, adminId: string, dto: RejectModerationDto) {
    const reason = dto.reason?.trim();
    if (!reason) {
      throw new BadRequestException('Rejection reason is required');
    }
    const entity = await this.findEntity(type, id);
    entity.moderationStatus = ModerationStatus.REJECTED;
    entity.reviewedById = adminId;
    entity.reviewedAt = new Date();
    entity.rejectionReason = reason;
    await this.saveEntity(type, entity);

    await this.notifications.notifyUser(this.ownerOf(type, entity), {
      title: `Your ${LABELS[type].noun} was not approved`,
      message: `"${this.titleOf(type, entity)}" was rejected. Reason: ${reason}`,
      type: 'WARNING',
      relatedEntityType: type,
      relatedEntityId: id,
    });
    return this.findEntity(type, id);
  }

  private ownerOf(type: ModerationContentType, e: ModeratedEntity): string {
    switch (type) {
      case 'past-paper':
        return (e as PastPaper).uploadedById;
      case 'teacher-review':
        return (e as TeacherReview).studentId;
      case 'maintenance':
        return (e as MaintenanceRequest).requesterId;
      case 'event':
        return (e as CampusEvent).createdById;
      case 'ride-post':
        return (e as RidePost).userId;
    }
  }

  private titleOf(type: ModerationContentType, e: ModeratedEntity): string {
    switch (type) {
      case 'teacher-review':
        return `Review of ${(e as TeacherReview).teacherName}`;
      case 'ride-post': {
        const r = e as RidePost;
        return `${r.fromArea} → ${r.toArea} at ${to12h(r.departureTime)}`;
      }
      default:
        return (e as PastPaper | MaintenanceRequest | CampusEvent).title;
    }
  }

  private toItem(
    type: ModerationContentType,
    e: ModeratedEntity,
    title: string,
    summary: string,
    user: { id: string; name: string; email: string } | null | undefined,
  ): ModerationQueueItem {
    return {
      type,
      id: e.id,
      title,
      summary: summary?.slice(0, 400) || '',
      submittedBy: user ? { id: user.id, name: user.name, email: user.email } : null,
      createdAt: e.createdAt,
      moderationStatus: e.moderationStatus,
      aiSpamScore: 'aiSpamScore' in e ? e.aiSpamScore : null,
      aiReviewNote: e.aiReviewNote,
    };
  }

  private repoFor(type: ModerationContentType): Repository<ModeratedEntity> {
    const repos: Record<ModerationContentType, Repository<ModeratedEntity>> = {
      'past-paper': this.pastPaperRepository,
      'teacher-review': this.teacherReviewRepository,
      maintenance: this.maintenanceRepository,
      event: this.eventRepository,
      'ride-post': this.rideRepository,
    };
    const repo = repos[type];
    if (!repo) throw new BadRequestException(`Unknown moderation type: ${type}`);
    return repo;
  }

  private async findEntity(type: ModerationContentType, id: string): Promise<ModeratedEntity> {
    const entity = await this.repoFor(type).findOne({ where: { id } });
    if (!entity) {
      throw new NotFoundException(`${type} not found`);
    }
    return entity;
  }

  private async saveEntity(type: ModerationContentType, entity: ModeratedEntity) {
    return this.repoFor(type).save(entity);
  }
}
