import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
  Check,
} from 'typeorm';
import { ModerationStatus } from '../../common/enums';
import { User } from './user.entity';

@Entity('teacher_reviews')
@Index(['teacherName'])
@Index(['department'])
@Index(['courseCode'])
@Index(['moderationStatus'])
@Check(`"rating" >= 1 AND "rating" <= 5`)
export class TeacherReview {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'teacher_name', length: 100 })
  teacherName: string;

  @Column({ length: 100 })
  department: string;

  @Column({ name: 'course_code', type: 'varchar', length: 50, nullable: true })
  courseCode: string | null;

  @Column({ type: 'int' })
  rating: number;

  @Column({ type: 'text' })
  comment: string;

  @ManyToOne(() => User, (user) => user.teacherReviews, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'student_id' })
  student: User;

  @Column({ name: 'student_id', type: 'uuid' })
  studentId: string;

  @Column({ name: 'is_anonymous', type: 'boolean', default: true })
  isAnonymous: boolean;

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
