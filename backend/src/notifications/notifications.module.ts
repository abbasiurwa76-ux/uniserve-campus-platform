import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';
import { Notification } from '../database/entities/notification.entity';
import { User } from '../database/entities/user.entity';
import { Department } from '../database/entities/department.entity';

/**
 * Global so every feature module can inject NotificationsService without
 * importing this module (avoids circular imports between feature modules).
 */
@Global()
@Module({
  imports: [TypeOrmModule.forFeature([Notification, User, Department])],
  controllers: [NotificationsController],
  providers: [NotificationsService],
  exports: [NotificationsService],
})
export class NotificationsModule {}
