import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { User } from './user.entity';
import { Department } from './department.entity';

@Entity('past_papers')
@Index(['courseCode'])
@Index(['semester', 'year'])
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

  @Column({ name: 'file_url', type: 'varchar', length: 500 })
  fileUrl: string;

  @ManyToOne(() => User, (user) => user.pastPapersUploaded, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'uploaded_by_id' })
  uploadedBy: User;

  @Column({ name: 'uploaded_by_id', type: 'uuid' })
  uploadedById: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
