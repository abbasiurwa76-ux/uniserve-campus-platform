import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
  Check,
} from 'typeorm';
import { BookingStatus } from '../../common/enums';
import { User } from './user.entity';
import { Facility } from './facility.entity';

@Entity('bookings')
@Index(['facilityId', 'startTime', 'endTime'])
@Index(['userId'])
@Check(`"end_time" > "start_time"`)
export class Booking {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, (user) => user.bookings, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'user_id' })
  userId: string;

  @ManyToOne(() => Facility, (facility) => facility.bookings, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'facility_id' })
  facility: Facility;

  @Column({ name: 'facility_id' })
  facilityId: string;

  @Column({ type: 'timestamp', name: 'start_time' })
  startTime: Date;

  @Column({ type: 'timestamp', name: 'end_time' })
  endTime: Date;

  @Column({ type: 'text', nullable: true })
  purpose: string;

  @Column({
    type: 'enum',
    enum: BookingStatus,
    enumName: 'booking_status_enum',
    default: BookingStatus.PENDING,
  })
  status: BookingStatus;

  @Column({ name: 'approved_by_id', type: 'uuid', nullable: true })
  approvedById: string;

  @Column({ type: 'text', nullable: true, name: 'rejection_reason' })
  rejectionReason: string | null;

  /** Why the AI confirmed the booking itself, or why it left it for an admin. */
  @Column({ type: 'text', nullable: true, name: 'ai_review_note' })
  aiReviewNote: string | null;

  @Column({ name: 'is_recurring', default: false })
  isRecurring: boolean;

  @Column({ name: 'parent_booking_id', type: 'uuid', nullable: true })
  parentBookingId: string;

  @Column({ name: 'recurrence_pattern', type: 'varchar', length: 50, nullable: true })
  recurrencePattern: string; // e.g., 'WEEKLY'

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
