import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

export interface BusStop {
  stop: string;
  /** Morning pickup time, HH:mm (24h). */
  time: string;
}

/** A university-operated bus route with its morning stops and return time. */
@Entity('bus_routes')
export class BusRoute {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'route_number', type: 'varchar', length: 10, unique: true })
  routeNumber: string;

  @Column({ type: 'varchar', length: 120 })
  name: string;

  @Column({ type: 'jsonb', default: () => "'[]'" })
  stops: BusStop[];

  /** Departure from campus in the afternoon, HH:mm. */
  @Column({ name: 'return_departure', type: 'varchar', length: 5 })
  returnDeparture: string;

  @Column({ name: 'operating_days', type: 'varchar', length: 40, default: 'Mon-Fri' })
  operatingDays: string;

  @Column({ name: 'vehicle_number', type: 'varchar', length: 20, nullable: true })
  vehicleNumber: string | null;

  @Column({ type: 'int', default: 40 })
  seats: number;

  @Column({ name: 'fare_per_month', type: 'int', default: 0 })
  farePerMonth: number;

  @Column({ name: 'contact_phone', type: 'varchar', length: 20, nullable: true })
  contactPhone: string | null;

  @Column({ type: 'varchar', length: 300, nullable: true })
  notes: string | null;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
