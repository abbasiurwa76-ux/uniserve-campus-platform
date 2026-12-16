import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ModerationController } from './moderation.controller';
import { ModerationService } from './moderation.service';
import { PastPaper } from '../database/entities/past-paper.entity';
import { TeacherReview } from '../database/entities/teacher-review.entity';
import { MaintenanceRequest } from '../database/entities/maintenance-request.entity';
import { CampusEvent } from '../database/entities/campus-event.entity';
import { RidePost } from '../database/entities/ride-post.entity';
import { Complaint } from '../database/entities/complaint.entity';
import { ComplaintStatusHistory } from '../database/entities/complaint-status-history.entity';
import { Department } from '../database/entities/department.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      PastPaper,
      TeacherReview,
      MaintenanceRequest,
      CampusEvent,
      RidePost,
      Complaint,
      ComplaintStatusHistory,
      Department,
    ]),
  ],
  controllers: [ModerationController],
  providers: [ModerationService],
  exports: [ModerationService],
})
export class ModerationModule {}
