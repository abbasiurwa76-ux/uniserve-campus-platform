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
import { ComplaintStatus, ModerationStatus, Priority } from '../../common/enums';
import { User } from './user.entity';
import { Department } from './department.entity';
import { ComplaintComment } from './complaint-comment.entity';
import { ComplaintStatusHistory } from './complaint-status-history.entity';
import { Attachment } from './attachment.entity';

@Entity('complaints')
@Index(['status', 'priority'])
@Index(['submittedById'])
@Index(['departmentId'])
export class Complaint {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 200 })
  title: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'varchar', length: 200, nullable: true })
  location: string | null;

  @Column({
    type: 'enum',
    enum: ComplaintStatus,
    enumName: 'complaint_status_enum',
    default: ComplaintStatus.SUBMITTED,
  })
  status: ComplaintStatus;

  @Column({
    type: 'enum',
    enum: Priority,
    enumName: 'priority_enum',
    default: Priority.MEDIUM,
  })
  priority: Priority;

  @ManyToOne(() => User, (user) => user.complaintsSubmitted, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'submitted_by_id' })
  submittedBy: User;

  @Column({ name: 'submitted_by_id' })
  submittedById: string;

  @ManyToOne(() => Department, (dept) => dept.complaints, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'department_id' })
  department: Department;

  @Column({ name: 'department_id', type: 'uuid', nullable: true })
  departmentId: string | null;

  @Column({ name: 'predicted_department', type: 'varchar', length: 100, nullable: true })
  predictedDepartment: string | null;

  @Column({ name: 'ai_confidence', type: 'float', nullable: true })
  aiConfidence: number | null;

  /** AI spam screen: APPROVED complaints are routed, SPAM ones wait for an admin. */
  @Column({
    name: 'moderation_status',
    type: 'enum',
    enum: ModerationStatus,
    enumName: 'moderation_status_enum',
    default: ModerationStatus.APPROVED,
  })
  moderationStatus: ModerationStatus;

  @Column({ name: 'ai_spam_score', type: 'float', nullable: true })
  aiSpamScore: number | null;

  @Column({ name: 'ai_review_note', type: 'text', nullable: true })
  aiReviewNote: string | null;

  @Column({ name: 'reviewed_by_id', type: 'uuid', nullable: true })
  reviewedById: string | null;

  @Column({ name: 'reviewed_at', type: 'timestamp', nullable: true })
  reviewedAt: Date | null;

  @Column({ name: 'rejection_reason', type: 'text', nullable: true })
  rejectionReason: string | null;

  @ManyToOne(() => User, (user) => user.complaintsAssigned, {
    onDelete: 'SET NULL',
    nullable: true,
  })
  @JoinColumn({ name: 'assigned_to_id' })
  assignedTo: User;

  @Column({ name: 'assigned_to_id', type: 'uuid', nullable: true })
  assignedToId: string | null;

  @Column({ name: 'resolved_at', type: 'timestamp', nullable: true })
  resolvedAt: Date | null;

  @Column({ name: 'due_date', type: 'timestamp', nullable: true })
  dueDate: Date | null;

  @Column({ name: 'is_overdue', default: false })
  isOverdue: boolean;

  @Column({ name: 'student_feedback', type: 'text', nullable: true })
  studentFeedback: string | null;

  @Column({ name: 'student_rating', type: 'int', nullable: true })
  studentRating: number | null; // 1-5

  @Column({ name: 'reopen_count', type: 'int', default: 0 })
  reopenCount: number;

  @OneToMany(() => ComplaintComment, (comment) => comment.complaint)
  comments: ComplaintComment[];

  @OneToMany(() => ComplaintStatusHistory, (history) => history.complaint)
  statusHistory: ComplaintStatusHistory[];

  @OneToMany(() => Attachment, (attachment) => attachment.complaint)
  attachments: Attachment[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
