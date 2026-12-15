import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PastPapersController } from './past-papers.controller';
import { PastPapersService } from './past-papers.service';
import { PastPaper } from '../database/entities/past-paper.entity';
import { PastPaperComment } from '../database/entities/past-paper-comment.entity';
import { AiModule } from '../ai/ai.module';

@Module({
  imports: [TypeOrmModule.forFeature([PastPaper, PastPaperComment]), AiModule],
  controllers: [PastPapersController],
  providers: [PastPapersService],
  exports: [PastPapersService],
})
export class PastPapersModule {}
