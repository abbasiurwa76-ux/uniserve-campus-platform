import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Complaint } from './complaint.entity';
import { MaintenanceRequest } from './maintenance-request.entity';

@Entity('attachments')
export class Attachment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'file_name', length: 255 })
  fileName: string;

  @Column({ name: 'file_path', length: 500 })
  filePath: string;

  @Column({ name: 'file_type', length: 100 })
  fileType: string;

  @Column({ name: 'file_size', type: 'int' })
  fileSize: number; // in bytes

  @ManyToOne(() => Complaint, (complaint) => complaint.attachments, {
    onDelete: 'CASCADE',
    nullable: true,
  })
  @JoinColumn({ name: 'complaint_id' })
  complaint: Complaint;

  @Column({ name: 'complaint_id', nullable: true })
  complaintId: string;

  @ManyToOne(() => MaintenanceRequest, (request) => request.attachments, {
    onDelete: 'CASCADE',
    nullable: true,
  })
  @JoinColumn({ name: 'maintenance_request_id' })
  maintenanceRequest: MaintenanceRequest;

  @Column({ name: 'maintenance_request_id', nullable: true })
  maintenanceRequestId: string;

  @CreateDateColumn({ name: 'uploaded_at' })
  uploadedAt: Date;
}
