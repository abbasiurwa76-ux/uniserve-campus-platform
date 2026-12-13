import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { analyticsController } from './analytics.controller';
import { analyticsService } from './analytics.service';

@Module({
  imports: [TypeOrmModule.forFeature([])],
  controllers: [analyticsController],
  providers: [analyticsService],
  exports: [analyticsService],
})
export class analyticsModule {}
