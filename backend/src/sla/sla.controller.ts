import { Controller } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { slaService } from './sla.service';

@ApiTags('sla')
@Controller('sla')
export class slaController {
  constructor(private readonly service: slaService) {}
}
