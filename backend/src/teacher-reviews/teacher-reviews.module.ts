import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TeacherReviewsController } from './teacher-reviews.controller';
import { TeacherReviewsService } from './teacher-reviews.service';
import { TeacherReview } from '../database/entities/teacher-review.entity';

@Module({
  imports: [TypeOrmModule.forFeature([TeacherReview])],
  controllers: [TeacherReviewsController],
  providers: [TeacherReviewsService],
  exports: [TeacherReviewsService],
})
export class TeacherReviewsModule {}
