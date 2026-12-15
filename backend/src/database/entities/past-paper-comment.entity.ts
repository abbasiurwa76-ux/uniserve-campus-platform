import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { PastPaper } from './past-paper.entity';
import { User } from './user.entity';

/** A question or remark a student leaves under a past paper. */
@Entity('past_paper_comments')
export class PastPaperComment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => PastPaper, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'paper_id' })
  paper: PastPaper;

  @Column({ name: 'paper_id', type: 'uuid' })
  paperId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  /** Optional pointer such as "Q3" or "Q2(b)". */
  @Column({ name: 'question_ref', type: 'varchar', length: 20, nullable: true })
  questionRef: string | null;

  @Column({ type: 'text' })
  content: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
