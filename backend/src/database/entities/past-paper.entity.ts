import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { ModerationStatus } from '../../common/enums';
import { User } from './user.entity';
import { Department } from './department.entity';

@Entity('past_papers')
@Index(['courseCode'])
@Index(['semester', 'year'])
@Index(['moderationStatus'])
export class PastPaper {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 200 })
  title: string;

  @Column({ name: 'course_code', length: 50 })
  courseCode: string;

  @Column({ name: 'course_name', length: 200 })
  courseName: string;

  @Column({ length: 50 })
  semester: string;

  @Column({ type: 'int' })
  year: number;

  @ManyToOne(() => Department, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'department_id' })
  department: Department;

  @Column({ name: 'department_id', type: 'uuid', nullable: true })
  departmentId: string | null;

  @Column({ name: 'file_url', type: 'varchar', length: 500, nullable: true })
  fileUrl: string | null;

  @ManyToOne(() => User, (user) => user.pastPapersUploaded, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'uploaded_by_id' })
  uploadedBy: User;

  @Column({ name: 'uploaded_by_id', type: 'uuid' })
  uploadedById: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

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

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
