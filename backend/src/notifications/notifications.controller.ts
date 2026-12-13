import { Controller } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { notificationsService } from './notifications.service';

@ApiTags('notifications')
@Controller('notifications')
export class notificationsController {
  constructor(private readonly service: notificationsService) {}
}
