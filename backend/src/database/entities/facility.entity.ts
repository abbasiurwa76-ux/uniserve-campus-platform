import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { Booking } from './booking.entity';
import { MaintenanceRequest } from './maintenance-request.entity';

@Entity('facilities')
export class Facility {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 100 })
  name: string;

  @Column({ length: 50 })
  type: string; // e.g., 'Lab', 'Hall', 'Room'

  @Column({ length: 50, nullable: true })
  building: string;

  @Column({ length: 20, nullable: true, name: 'room_number' })
  roomNumber: string;

  @Column({ type: 'int', default: 0 })
  capacity: number;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'text', nullable: true })
  amenities: string; // JSON string or comma-separated

  @Column({ default: true, name: 'is_available' })
  isAvailable: boolean;

  @OneToMany(() => Booking, (booking) => booking.facility)
  bookings: Booking[];

  @OneToMany(() => MaintenanceRequest, (request) => request.facility)
  maintenanceRequests: MaintenanceRequest[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
