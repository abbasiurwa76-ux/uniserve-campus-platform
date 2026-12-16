import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Priority } from '../../common/enums';
import { User } from './user.entity';

export enum DutyStatus {
  ASSIGNED = 'ASSIGNED',
  IN_PROGRESS = 'IN_PROGRESS',
  DONE = 'DONE',
  CANCELLED = 'CANCELLED',
}

/** A task an admin or faculty member hands to a department officer. */
@Entity('officer_duties')
@Index(['assignedToId', 'status'])
@Index(['assignedById'])
export class OfficerDuty {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 150 })
  title: string;

  @Column({ type: 'text', nullable: true })
  details: string | null;

  @Column({ type: 'varchar', length: 10, default: Priority.MEDIUM })
  priority: Priority;

  @Column({ name: 'due_at', type: 'timestamp', nullable: true })
  dueAt: Date | null;

  @Column({ type: 'varchar', length: 15, default: DutyStatus.ASSIGNED })
  status: DutyStatus;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'assigned_to_id' })
  assignedTo: User;

  @Column({ name: 'assigned_to_id', type: 'uuid' })
  assignedToId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'assigned_by_id' })
  assignedBy: User;

  @Column({ name: 'assigned_by_id', type: 'uuid' })
  assignedById: string;

  /** What the officer reported when updating or finishing it. */
  @Column({ name: 'officer_note', type: 'text', nullable: true })
  officerNote: string | null;

  @Column({ name: 'started_at', type: 'timestamp', nullable: true })
  startedAt: Date | null;

  @Column({ name: 'completed_at', type: 'timestamp', nullable: true })
  completedAt: Date | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
