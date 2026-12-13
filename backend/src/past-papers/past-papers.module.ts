import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PastPapersController } from './past-papers.controller';
import { PastPapersService } from './past-papers.service';
import { PastPaper } from '../database/entities/past-paper.entity';
import { AiModule } from '../ai/ai.module';

@Module({
  imports: [TypeOrmModule.forFeature([PastPaper]), AiModule],
  controllers: [PastPapersController],
  providers: [PastPapersService],
  exports: [PastPapersService],
})
export class PastPapersModule {}
