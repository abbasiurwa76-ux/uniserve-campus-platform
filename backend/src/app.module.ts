import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { ScheduleModule } from '@nestjs/schedule';
import { APP_GUARD } from '@nestjs/core';

import appConfig from './config/app.config';
import databaseConfig from './config/database.config';
import jwtConfig from './config/jwt.config';
import { validationSchema } from './config/validation.schema';
import { dataSourceOptions } from './database/data-source';

import { AuthModule } from './auth/auth.module';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard';
import { ComplaintsModule } from './complaints/complaints.module';
import { BookingsModule } from './bookings/bookings.module';
import { AiModule } from './ai/ai.module';
import { AnnouncementsModule } from './announcements/announcements.module';
import { MaintenanceModule } from './maintenance/maintenance.module';
import { NotificationsModule } from './notifications/notifications.module';
import { EventsModule } from './events/events.module';
import { PastPapersModule } from './past-papers/past-papers.module';
import { TeacherReviewsModule } from './teacher-reviews/teacher-reviews.module';
import { FacilitiesModule } from './facilities/facilities.module';
import { ModerationModule } from './moderation/moderation.module';

@Module({
  imports: [
    // Configuration
    ConfigModule.forRoot({
      isGlobal: true,
      load: [appConfig, databaseConfig, jwtConfig],
      validationSchema,
    }),

    // Database
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: () => dataSourceOptions,
    }),

    // Rate limiting
    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => [
        {
          ttl: config.get('THROTTLE_TTL') || 60000,
          limit: config.get('THROTTLE_LIMIT') || 10,
        },
      ],
    }),

    // Task scheduling (for SLA checks, notifications, etc.)
    ScheduleModule.forRoot(),

    // Feature modules
    AuthModule,
    FacilitiesModule,
    ComplaintsModule,
    BookingsModule,
    AiModule,
    AnnouncementsModule,
    MaintenanceModule,
    NotificationsModule,
    EventsModule,
    PastPapersModule,
    TeacherReviewsModule,
    ModerationModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard, // Global JWT authentication
    },
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
