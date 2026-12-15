import { IsDateString, IsString, IsOptional, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class RescheduleBookingDto {
  @ApiProperty({ example: '2026-12-16T09:00:00Z' })
  @IsDateString()
  startTime: string;

  @ApiProperty({ example: '2026-12-16T11:00:00Z' })
  @IsDateString()
  endTime: string;

  @ApiPropertyOptional({ example: 'Rescheduled due to conflict' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}
