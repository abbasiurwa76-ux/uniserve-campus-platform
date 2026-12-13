import { Controller } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { analyticsService } from './analytics.service';

@ApiTags('analytics')
@Controller('analytics')
export class analyticsController {
  constructor(private readonly service: analyticsService) {}
}
