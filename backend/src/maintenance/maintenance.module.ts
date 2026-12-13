import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { maintenanceController } from './maintenance.controller';
import { maintenanceService } from './maintenance.service';

@Module({
  imports: [TypeOrmModule.forFeature([])],
  controllers: [maintenanceController],
  providers: [maintenanceService],
  exports: [maintenanceService],
})
export class maintenanceModule {}
