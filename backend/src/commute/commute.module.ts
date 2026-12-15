import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BusRoute } from '../database/entities/bus-route.entity';
import { RidePost } from '../database/entities/ride-post.entity';
import { Department } from '../database/entities/department.entity';
import { AiModule } from '../ai/ai.module';
import { CommuteController } from './commute.controller';
import { CommuteService } from './commute.service';

@Module({
  imports: [TypeOrmModule.forFeature([BusRoute, RidePost, Department]), AiModule],
  controllers: [CommuteController],
  providers: [CommuteService],
})
export class CommuteModule {}
