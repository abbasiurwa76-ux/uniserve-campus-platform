import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Index,
  Check,
} from 'typeorm';
import { EventStatus, ModerationStatus, VenueType } from '../../common/enums';
import { User } from './user.entity';
import { EventRegistration } from './event-registration.entity';

@Entity('campus_events')
@Index(['status'])
@Index(['startTime'])
@Index(['moderationStatus'])
@Check(`"end_time" > "start_time"`)
export class CampusEvent {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 200 })
  title: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ length: 200 })
  location: string;

  @Column({ length: 100, default: 'Islamabad' })
  city: string;

  @Column({
    name: 'venue_type',
    type: 'enum',
    enum: VenueType,
    enumName: 'venue_type_enum',
    default: VenueType.UNIVERSITY,
  })
  venueType: VenueType;

  @Column({ type: 'timestamp', name: 'start_time' })
  startTime: Date;

  @Column({ type: 'timestamp', name: 'end_time' })
  endTime: Date;

  @Column({ type: 'int', default: 0 })
  capacity: number;

  @Column({ name: 'poster_url', type: 'text', nullable: true })
  posterUrl: string | null;

  @Column({ name: 'external_link', type: 'varchar', length: 500, nullable: true })
  externalLink: string | null;

  @Column({ name: 'is_paid', type: 'boolean', default: false })
  isPaid: boolean;

  @Column({
    name: 'fee_amount',
    type: 'numeric',
    precision: 10,
    scale: 2,
    default: 0,
  })
  feeAmount: number;

  @Column({
    name: 'raast_merchant_id',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  raastMerchantId: string | null;

  @ManyToOne(() => User, (user) => user.eventsCreated, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'created_by_id' })
  createdBy: User;

  @Column({ name: 'created_by_id' })
  createdById: string;

  @Column({
    type: 'enum',
    enum: EventStatus,
    enumName: 'event_status_enum',
    default: EventStatus.UPCOMING,
  })
  status: EventStatus;

  @Column({
    name: 'moderation_status',
    type: 'enum',
    enum: ModerationStatus,
    enumName: 'moderation_status_enum',
    default: ModerationStatus.PENDING,
  })
  moderationStatus: ModerationStatus;

  @Column({
    name: 'ai_spam_score',
    type: 'float',
    nullable: true,
  })
  aiSpamScore: number | null;

  @Column({ name: 'ai_review_note', type: 'text', nullable: true })
  aiReviewNote: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'reviewed_by_id' })
  reviewedBy: User | null;

  @Column({ name: 'reviewed_by_id', type: 'uuid', nullable: true })
  reviewedById: string | null;

  @Column({ name: 'reviewed_at', type: 'timestamp', nullable: true })
  reviewedAt: Date | null;

  @Column({ name: 'rejection_reason', type: 'text', nullable: true })
  rejectionReason: string | null;

  @OneToMany(() => EventRegistration, (registration) => registration.event)
  registrations: EventRegistration[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
