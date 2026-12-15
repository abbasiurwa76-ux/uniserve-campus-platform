import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { User } from './user.entity';
import { Complaint } from './complaint.entity';

@Entity('departments')
export class Department {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 100, unique: true })
  name: string;

  /** Stable workflow code (IT, MAINTENANCE, TRANSPORT, SECURITY, ...). */
  @Column({ type: 'varchar', length: 30, unique: true, nullable: true })
  code: string | null;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ length: 100, nullable: true })
  email: string;

  @Column({ length: 20, nullable: true })
  phone: string;

  @Column({ default: true, name: 'is_active' })
  isActive: boolean;

  @OneToMany(() => User, (user) => user.department)
  officers: User[];

  @OneToMany(() => Complaint, (complaint) => complaint.department)
  complaints: Complaint[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
