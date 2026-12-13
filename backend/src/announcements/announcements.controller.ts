import { Controller } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { announcementsService } from './announcements.service';

@ApiTags('announcements')
@Controller('announcements')
export class announcementsController {
  constructor(private readonly service: announcementsService) {}
}
