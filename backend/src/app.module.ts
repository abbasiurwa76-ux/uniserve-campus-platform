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
import { RolesGuard } from './common/guards/roles.guard';
import { UsersModule } from './users/users.module';
import { DepartmentsModule } from './departments/departments.module';
import { DashboardModule } from './dashboard/dashboard.module';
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
import { LostFoundModule } from './lost-found/lost-found.module';
import { DutiesModule } from './duties/duties.module';
import { HealthModule } from './health/health.module';
import { MailModule } from './mail/mail.module';
import { TransportModule } from './transport/transport.module';
import { CommuteModule } from './commute/commute.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [appConfig, databaseConfig, jwtConfig],
      validationSchema,
    }),

    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: () => dataSourceOptions,
    }),

    // Rate limiting. THROTTLE_TTL is configured in seconds; the throttler expects ms.
    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => [
        {
          name: 'default',
          ttl: Number(config.get('THROTTLE_TTL') ?? 60) * 1000,
          limit: Number(config.get('THROTTLE_LIMIT') ?? 120),
        },
      ],
    }),

    // Scheduled jobs (SLA breach detection)
    ScheduleModule.forRoot(),

    // Cross-cutting
    NotificationsModule,
    AiModule,

    // Identity & organisation
    AuthModule,
    UsersModule,
    DepartmentsModule,
    DashboardModule,

    // Campus services
    ComplaintsModule,
    FacilitiesModule,
    BookingsModule,
    MaintenanceModule,
    EventsModule,
    LostFoundModule,
    TransportModule,
    CommuteModule,
    AnnouncementsModule,
    PastPapersModule,
    TeacherReviewsModule,
    ModerationModule,
    DutiesModule,
    HealthModule,
    MailModule,
  ],
  providers: [
    // Order matters: authenticate -> authorise by role -> rate limit.
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule {}
