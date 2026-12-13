import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { slaController } from './sla.controller';
import { slaService } from './sla.service';

@Module({
  imports: [TypeOrmModule.forFeature([])],
  controllers: [slaController],
  providers: [slaService],
  exports: [slaService],
})
export class slaModule {}
