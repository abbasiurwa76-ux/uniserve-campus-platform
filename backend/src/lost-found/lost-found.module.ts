import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LostFoundItem } from '../database/entities/lost-found-item.entity';
import { Department } from '../database/entities/department.entity';
import { LostFoundController } from './lost-found.controller';
import { LostFoundService } from './lost-found.service';

@Module({
  imports: [TypeOrmModule.forFeature([LostFoundItem, Department])],
  controllers: [LostFoundController],
  providers: [LostFoundService],
})
export class LostFoundModule {}
