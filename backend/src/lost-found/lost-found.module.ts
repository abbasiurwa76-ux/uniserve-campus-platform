import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LostFoundController } from './lost-found.controller';
import { LostFoundService } from './lost-found.service';

@Module({
  imports: [TypeOrmModule.forFeature([])],
  controllers: [LostFoundController],
  providers: [LostFoundService],
  exports: [LostFoundService],
})
export class LostFoundModule {}
