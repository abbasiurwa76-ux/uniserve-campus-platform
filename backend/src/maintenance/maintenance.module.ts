import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MaintenanceController } from './maintenance.controller';
import { MaintenanceService } from './maintenance.service';
import { MaintenanceRequest } from '../database/entities/maintenance-request.entity';
import { Facility } from '../database/entities/facility.entity';
import { User } from '../database/entities/user.entity';
import { Department } from '../database/entities/department.entity';
import { AiModule } from '../ai/ai.module';

@Module({
  imports: [TypeOrmModule.forFeature([MaintenanceRequest, Facility, User, Department]), AiModule],
  controllers: [MaintenanceController],
  providers: [MaintenanceService],
  exports: [MaintenanceService],
})
export class MaintenanceModule {}
