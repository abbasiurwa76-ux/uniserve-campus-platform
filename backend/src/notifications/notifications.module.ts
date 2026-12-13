import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { notificationsController } from './notifications.controller';
import { notificationsService } from './notifications.service';

@Module({
  imports: [TypeOrmModule.forFeature([])],
  controllers: [notificationsController],
  providers: [notificationsService],
  exports: [notificationsService],
})
export class notificationsModule {}
