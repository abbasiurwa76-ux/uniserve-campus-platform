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
import { LostFoundCategory, LostFoundStatus, LostFoundType } from '../../common/enums';
import { User } from './user.entity';

@Entity('lost_found_items')
@Index(['status', 'type'])
@Index(['reportedById'])
export class LostFoundItem {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'enum', enum: LostFoundType, enumName: 'lost_found_type_enum' })
  type: LostFoundType;

  @Column({ length: 150 })
  title: string;

  @Column({ type: 'text' })
  description: string;

  @Column({
    type: 'enum',
    enum: LostFoundCategory,
    enumName: 'lost_found_category_enum',
    default: LostFoundCategory.OTHER,
  })
  category: LostFoundCategory;

  @Column({ length: 200 })
  location: string;

  @Column({ name: 'occurred_on', type: 'date' })
  occurredOn: string;

  /** Optional photo stored as a small data:image URL. */
  @Column({ name: 'image_url', type: 'text', nullable: true })
  imageUrl: string | null;

  @Column({
    type: 'enum',
    enum: LostFoundStatus,
    enumName: 'lost_found_status_enum',
    default: LostFoundStatus.OPEN,
  })
  status: LostFoundStatus;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'reported_by_id' })
  reportedBy: User;

  @Column({ name: 'reported_by_id', type: 'uuid' })
  reportedById: string;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'claimed_by_id' })
  claimedBy: User | null;

  @Column({ name: 'claimed_by_id', type: 'uuid', nullable: true })
  claimedById: string | null;

  @Column({ name: 'claim_message', type: 'text', nullable: true })
  claimMessage: string | null;

  @Column({ name: 'claimed_at', type: 'timestamp', nullable: true })
  claimedAt: Date | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'resolved_by_id' })
  resolvedBy: User | null;

  @Column({ name: 'resolved_by_id', type: 'uuid', nullable: true })
  resolvedById: string | null;

  @Column({ name: 'resolved_at', type: 'timestamp', nullable: true })
  resolvedAt: Date | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
