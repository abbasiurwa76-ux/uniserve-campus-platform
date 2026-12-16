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
} from 'typeorm';
import { MaintenanceStatus, Priority, ModerationStatus } from '../../common/enums';
import { User } from './user.entity';
import { Facility } from './facility.entity';
import { Attachment } from './attachment.entity';

@Entity('maintenance_requests')
@Index(['status'])
@Index(['facilityId'])
@Index(['moderationStatus'])
export class MaintenanceRequest {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 200 })
  title: string;

  @Column({ type: 'text' })
  description: string;

  @Column({
    type: 'enum',
    enum: MaintenanceStatus,
    enumName: 'maintenance_status_enum',
    default: MaintenanceStatus.REPORTED,
  })
  status: MaintenanceStatus;

  @Column({
    type: 'enum',
    enum: Priority,
    enumName: 'priority_enum',
    default: Priority.MEDIUM,
  })
  priority: Priority;

  @ManyToOne(() => Facility, (facility) => facility.maintenanceRequests, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'facility_id' })
  facility: Facility;

  @Column({ name: 'facility_id' })
  facilityId: string;

  @ManyToOne(() => User, (user) => user.maintenanceRequestsCreated, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'requester_id' })
  requester: User;

  @Column({ name: 'requester_id' })
  requesterId: string;

  @ManyToOne(() => User, (user) => user.maintenanceRequestsAssigned, {
    onDelete: 'SET NULL',
    nullable: true,
  })
  @JoinColumn({ name: 'assigned_to_id' })
  assignedTo: User;

  @Column({ name: 'assigned_to_id', type: 'uuid', nullable: true })
  assignedToId: string | null;

  @Column({ name: 'completed_at', type: 'timestamp', nullable: true })
  completedAt: Date | null;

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

  @OneToMany(() => Attachment, (attachment) => attachment.maintenanceRequest)
  attachments: Attachment[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
