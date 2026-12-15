import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TransportRequest } from '../database/entities/transport-request.entity';
import { Department } from '../database/entities/department.entity';
import { TransportController } from './transport.controller';
import { TransportService } from './transport.service';

@Module({
  imports: [TypeOrmModule.forFeature([TransportRequest, Department])],
  controllers: [TransportController],
  providers: [TransportService],
})
export class TransportModule {}
