import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AiController } from './ai.controller';
import { AiService } from './ai.service';
import { Complaint } from '../database/entities/complaint.entity';
import { Department } from '../database/entities/department.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Complaint, Department])],
  controllers: [AiController],
  providers: [AiService],
  exports: [AiService],
})
export class AiModule {}
