import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { eventsController } from './events.controller';
import { eventsService } from './events.service';

@Module({
  imports: [TypeOrmModule.forFeature([])],
  controllers: [eventsController],
  providers: [eventsService],
  exports: [eventsService],
})
export class eventsModule {}
