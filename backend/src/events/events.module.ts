import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EventsController } from './events.controller';
import { EventsService } from './events.service';
import { CampusEvent } from '../database/entities/campus-event.entity';
import { EventRegistration } from '../database/entities/event-registration.entity';

@Module({
  imports: [TypeOrmModule.forFeature([CampusEvent, EventRegistration])],
  controllers: [EventsController],
  providers: [EventsService],
  exports: [EventsService],
})
export class EventsModule {}
