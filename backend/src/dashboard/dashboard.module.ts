import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  Booking,
  CampusEvent,
  Complaint,
  Department,
  LostFoundItem,
  MaintenanceRequest,
  Notification,
  TransportRequest,
  User,
} from '../database/entities';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Complaint,
      Booking,
      MaintenanceRequest,
      TransportRequest,
      LostFoundItem,
      Department,
      User,
      Notification,
      CampusEvent,
    ]),
  ],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
