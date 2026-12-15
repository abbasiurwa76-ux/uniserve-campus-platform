import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { ModerationStatus } from '../../common/enums';
import { User } from './user.entity';

export enum RidePostType {
  OFFER = 'OFFER',
  REQUEST = 'REQUEST',
}

/**
 * Student-to-student commute sharing: an OFFER has free seats in a car/van,
 * a REQUEST is someone looking for a ride. Shown only after moderation.
 */
@Entity('ride_posts')
export class RidePost {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 10 })
  type: RidePostType;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @Column({ name: 'from_area', type: 'varchar', length: 120 })
  fromArea: string;

  @Column({ name: 'to_area', type: 'varchar', length: 120 })
  toArea: string;

  @Column({ name: 'departure_time', type: 'varchar', length: 5 })
  departureTime: string;

  @Column({ name: 'return_time', type: 'varchar', length: 5, nullable: true })
  returnTime: string | null;

  @Column({ type: 'varchar', length: 40, default: 'Mon-Fri' })
  days: string;

  @Column({ type: 'int' })
  seats: number;

  @Column({ name: 'contact_phone', type: 'varchar', length: 20 })
  contactPhone: string;

  @Column({ type: 'varchar', length: 80, nullable: true })
  vehicle: string | null;

  @Column({ name: 'cost_per_month', type: 'int', nullable: true })
  costPerMonth: number | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  notes: string | null;

  @Column({
    name: 'moderation_status',
    type: 'enum',
    enum: ModerationStatus,
    enumName: 'moderation_status_enum',
    default: ModerationStatus.PENDING,
  })
  moderationStatus: ModerationStatus;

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

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
