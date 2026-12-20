import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { UserRole } from '../../common/enums';
import { Department } from './department.entity';
import { Complaint } from './complaint.entity';
import { ComplaintComment } from './complaint-comment.entity';
import { Booking } from './booking.entity';
import { MaintenanceRequest } from './maintenance-request.entity';
import { Announcement } from './announcement.entity';
import { Notification } from './notification.entity';
import { RefreshToken } from './refresh-token.entity';
import { PastPaper } from './past-paper.entity';
import { TeacherReview } from './teacher-review.entity';
import { CampusEvent } from './campus-event.entity';
import { EventRegistration } from './event-registration.entity';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 100 })
  name: string;

  @Column({ unique: true, length: 100 })
  email: string;

  @Column({ name: 'registration_id', type: 'varchar', unique: true, length: 50, nullable: true })
  registrationId: string | null;

  @Column({ length: 255, select: false })
  password: string;

  /** Google account id (`sub`) for "Continue with Google"; never sent to clients. */
  @Column({ name: 'google_id', type: 'varchar', length: 64, nullable: true, select: false })
  googleId: string | null;

  @Column({
    type: 'enum',
    enum: UserRole,
    enumName: 'user_role_enum',
    default: UserRole.STUDENT,
  })
  role: UserRole;

  @Column({ name: 'avatar_url', type: 'text', nullable: true })
  avatarUrl: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  phone: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  program: string | null;

  @Column({ type: 'smallint', nullable: true })
  semester: number | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  bio: string | null;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @ManyToOne(() => Department, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'department_id' })
  department: Department;

  @Column({ name: 'department_id', type: 'uuid', nullable: true })
  departmentId: string | null;

  @OneToMany(() => Complaint, (complaint) => complaint.submittedBy)
  complaintsSubmitted: Complaint[];

  @OneToMany(() => Complaint, (complaint) => complaint.assignedTo)
  complaintsAssigned: Complaint[];

  @OneToMany(() => ComplaintComment, (comment) => comment.user)
  comments: ComplaintComment[];

  @OneToMany(() => Booking, (booking) => booking.user)
  bookings: Booking[];

  @OneToMany(() => MaintenanceRequest, (request) => request.requester)
  maintenanceRequestsCreated: MaintenanceRequest[];

  @OneToMany(() => MaintenanceRequest, (request) => request.assignedTo)
  maintenanceRequestsAssigned: MaintenanceRequest[];

  @OneToMany(() => Announcement, (announcement) => announcement.createdBy)
  announcements: Announcement[];

  @OneToMany(() => Notification, (notification) => notification.user)
  notifications: Notification[];

  @OneToMany(() => RefreshToken, (token) => token.user)
  refreshTokens: RefreshToken[];

  @OneToMany(() => PastPaper, (paper) => paper.uploadedBy)
  pastPapersUploaded: PastPaper[];

  @OneToMany(() => TeacherReview, (review) => review.student)
  teacherReviews: TeacherReview[];

  @OneToMany(() => CampusEvent, (event) => event.createdBy)
  eventsCreated: CampusEvent[];

  @OneToMany(() => EventRegistration, (registration) => registration.user)
  eventRegistrations: EventRegistration[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
