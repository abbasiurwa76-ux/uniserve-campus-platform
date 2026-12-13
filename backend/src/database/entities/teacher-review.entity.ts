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
import { User } from './user.entity';

@Entity('teacher_reviews')
@Index(['teacherName'])
@Index(['department'])
@Index(['courseCode'])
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

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
