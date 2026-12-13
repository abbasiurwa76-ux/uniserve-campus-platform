import { Controller } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { transportService } from './transport.service';

@ApiTags('transport')
@Controller('transport')
export class transportController {
  constructor(private readonly service: transportService) {}
}
