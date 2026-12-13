import { Controller } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { faqService } from './faq.service';

@ApiTags('faq')
@Controller('faq')
export class faqController {
  constructor(private readonly service: faqService) {}
}
