import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ComplaintsController } from './complaints.controller';
import { ComplaintsService } from './complaints.service';
import { SlaService } from './sla.service';
import { Complaint } from '../database/entities/complaint.entity';
import { ComplaintComment } from '../database/entities/complaint-comment.entity';
import { ComplaintStatusHistory } from '../database/entities/complaint-status-history.entity';
import { Attachment } from '../database/entities/attachment.entity';
import { User } from '../database/entities/user.entity';
import { Department } from '../database/entities/department.entity';
import { AiModule } from '../ai/ai.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Complaint,
      ComplaintComment,
      ComplaintStatusHistory,
      Attachment,
      User,
      Department,
    ]),
    AiModule, // TF-IDF + Naive Bayes classifier used for routing
  ],
  controllers: [ComplaintsController],
  providers: [ComplaintsService, SlaService],
  exports: [ComplaintsService, SlaService],
})
export class ComplaintsModule {}
