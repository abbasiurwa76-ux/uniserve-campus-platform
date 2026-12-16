import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { ComplaintStatus } from '../../common/enums';
import { User } from './user.entity';
import { Complaint } from './complaint.entity';

@Entity('complaint_status_history')
export class ComplaintStatusHistory {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Complaint, (complaint) => complaint.statusHistory, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'complaint_id' })
  complaint: Complaint;

  @Column({ name: 'complaint_id' })
  complaintId: string;

  @Column({
    name: 'old_status',
    type: 'enum',
    enum: ComplaintStatus,
    enumName: 'complaint_status_enum',
  })
  oldStatus: ComplaintStatus;

  @Column({
    name: 'new_status',
    type: 'enum',
    enum: ComplaintStatus,
    enumName: 'complaint_status_enum',
  })
  newStatus: ComplaintStatus;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'changed_by_id' })
  changedBy: User;

  @Column({ name: 'changed_by_id', nullable: true })
  changedById: string;

  @Column({ type: 'text', nullable: true })
  notes: string;

  @CreateDateColumn({ name: 'changed_at' })
  changedAt: Date;
}
