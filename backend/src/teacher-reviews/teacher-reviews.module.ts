import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TeacherReviewsController } from './teacher-reviews.controller';
import { TeacherReviewsService } from './teacher-reviews.service';
import { TeacherReview } from '../database/entities/teacher-review.entity';
import { AiModule } from '../ai/ai.module';

@Module({
  imports: [TypeOrmModule.forFeature([TeacherReview]), AiModule],
  controllers: [TeacherReviewsController],
  providers: [TeacherReviewsService],
  exports: [TeacherReviewsService],
})
export class TeacherReviewsModule {}
