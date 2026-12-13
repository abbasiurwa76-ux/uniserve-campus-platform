import { IsString, IsOptional } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class ApproveBookingDto {
  @ApiPropertyOptional({ example: 'Approved for department use' })
  @IsOptional()
  @IsString()
  notes?: string;
}

export class RejectBookingDto {
  @ApiPropertyOptional({ example: 'Facility not available at requested time' })
  @IsOptional()
  @IsString()
  reason?: string;
}
