import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { announcementsController } from './announcements.controller';
import { announcementsService } from './announcements.service';

@Module({
  imports: [TypeOrmModule.forFeature([])],
  controllers: [announcementsController],
  providers: [announcementsService],
  exports: [announcementsService],
})
export class announcementsModule {}
