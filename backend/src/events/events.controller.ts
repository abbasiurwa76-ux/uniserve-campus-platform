import { Controller } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { eventsService } from './events.service';

@ApiTags('events')
@Controller('events')
export class eventsController {
  constructor(private readonly service: eventsService) {}
}
