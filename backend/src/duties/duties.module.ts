import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OfficerDuty } from '../database/entities/officer-duty.entity';
import { User } from '../database/entities/user.entity';
import { DutiesController } from './duties.controller';
import { DutiesService } from './duties.service';

@Module({
  imports: [TypeOrmModule.forFeature([OfficerDuty, User])],
  controllers: [DutiesController],
  providers: [DutiesService],
})
export class DutiesModule {}
