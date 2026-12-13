import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { transportController } from './transport.controller';
import { transportService } from './transport.service';

@Module({
  imports: [TypeOrmModule.forFeature([])],
  controllers: [transportController],
  providers: [transportService],
  exports: [transportService],
})
export class transportModule {}
