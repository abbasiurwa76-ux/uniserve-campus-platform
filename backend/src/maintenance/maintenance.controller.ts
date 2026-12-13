import { Controller } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { maintenanceService } from './maintenance.service';

@ApiTags('maintenance')
@Controller('maintenance')
export class maintenanceController {
  constructor(private readonly service: maintenanceService) {}
}
