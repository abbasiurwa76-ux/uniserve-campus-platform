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
import { EventRegistrationStatus } from '../../common/enums';
import { User } from './user.entity';
import { CampusEvent } from './campus-event.entity';

@Entity('event_registrations')
@Unique(['eventId', 'userId'])
@Index(['userId'])
@Index(['eventId', 'status'])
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

  @Column({ type: 'varchar', length: 64, nullable: true, unique: true })
  barcode: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
