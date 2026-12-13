import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { faqController } from './faq.controller';
import { faqService } from './faq.service';

@Module({
  imports: [TypeOrmModule.forFeature([])],
  controllers: [faqController],
  providers: [faqService],
  exports: [faqService],
})
export class faqModule {}
