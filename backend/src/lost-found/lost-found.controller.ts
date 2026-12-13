import { Controller } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { LostFoundService } from './lost-found.service';

@ApiTags('lost-found')
@Controller('lost-found')
export class LostFoundController {
  constructor(private readonly service: LostFoundService) {}
}
