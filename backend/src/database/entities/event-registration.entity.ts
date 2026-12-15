import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Unique,
  Index,
} from 'typeorm';
import { EventRegistrationStatus, PaymentStatus } from '../../common/enums';
import { User } from './user.entity';
import { CampusEvent } from './campus-event.entity';

@Entity('event_registrations')
@Unique(['eventId', 'userId'])
@Index(['userId'])
@Index(['eventId', 'status'])
@Index(['paymentStatus'])
export class EventRegistration {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => CampusEvent, (event) => event.registrations, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'event_id' })
  event: CampusEvent;

  @Column({ name: 'event_id' })
  eventId: string;

  @ManyToOne(() => User, (user) => user.eventRegistrations, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'user_id' })
  userId: string;

  @Column({
    type: 'enum',
    enum: EventRegistrationStatus,
    enumName: 'event_registration_status_enum',
    default: EventRegistrationStatus.REGISTERED,
  })
  status: EventRegistrationStatus;

  @Column({
    name: 'payment_status',
    type: 'enum',
    enum: PaymentStatus,
    enumName: 'payment_status_enum',
    default: PaymentStatus.NOT_REQUIRED,
  })
  paymentStatus: PaymentStatus;

  @Column({
    name: 'raast_reference',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  raastReference: string | null;

  @Column({ name: 'paid_at', type: 'timestamp', nullable: true })
  paidAt: Date | null;

  @Column({
    name: 'amount_paid',
    type: 'numeric',
    precision: 10,
    scale: 2,
    nullable: true,
  })
  amountPaid: number | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'approved_by_id' })
  approvedBy: User | null;

  @Column({ name: 'approved_by_id', type: 'uuid', nullable: true })
  approvedById: string | null;

  @Column({ name: 'approved_at', type: 'timestamp', nullable: true })
  approvedAt: Date | null;

  @Column({ type: 'varchar', length: 64, nullable: true, unique: true })
  barcode: string | null;

  @Column({ name: 'attendee_name', type: 'varchar', length: 100, nullable: true })
  attendeeName: string | null;

  @Column({ name: 'attendee_phone', type: 'varchar', length: 20, nullable: true })
  attendeePhone: string | null;

  @Column({ name: 'ticket_quantity', type: 'int', default: 1 })
  ticketQuantity: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
