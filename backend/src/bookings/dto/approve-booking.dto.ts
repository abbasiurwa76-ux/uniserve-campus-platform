import { IsString, IsOptional, MaxLength } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class ApproveBookingDto {
  @ApiPropertyOptional({ example: 'Approved for department use' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}

export class RejectBookingDto {
  @ApiPropertyOptional({ example: 'Facility not available at requested time' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}
