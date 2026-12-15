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
import { TransportStatus, VehicleType } from '../../common/enums';
import { User } from './user.entity';

@Entity('transport_requests')
@Index(['status', 'departureTime'])
@Index(['requesterId'])
export class TransportRequest {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'requester_id' })
  requester: User;

  @Column({ name: 'requester_id', type: 'uuid' })
  requesterId: string;

  @Column({
    name: 'vehicle_type',
    type: 'enum',
    enum: VehicleType,
    enumName: 'vehicle_type_enum',
  })
  vehicleType: VehicleType;

  @Column({ name: 'pickup_location', length: 200 })
  pickupLocation: string;

  @Column({ length: 200 })
  destination: string;

  @Column({ name: 'departure_time', type: 'timestamp' })
  departureTime: Date;

  @Column({ name: 'return_time', type: 'timestamp', nullable: true })
  returnTime: Date | null;

  @Column({ type: 'int' })
  passengers: number;

  @Column({ type: 'text' })
  purpose: string;

  @Column({
    type: 'enum',
    enum: TransportStatus,
    enumName: 'transport_status_enum',
    default: TransportStatus.PENDING,
  })
  status: TransportStatus;

  @Column({ name: 'vehicle_number', type: 'varchar', length: 30, nullable: true })
  vehicleNumber: string | null;

  @Column({ name: 'driver_name', type: 'varchar', length: 100, nullable: true })
  driverName: string | null;

  @Column({ name: 'driver_phone', type: 'varchar', length: 20, nullable: true })
  driverPhone: string | null;

  @Column({ name: 'officer_notes', type: 'text', nullable: true })
  officerNotes: string | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'handled_by_id' })
  handledBy: User | null;

  @Column({ name: 'handled_by_id', type: 'uuid', nullable: true })
  handledById: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
