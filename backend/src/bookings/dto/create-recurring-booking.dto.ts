import {
  IsUUID,
  IsDateString,
  IsString,
  IsOptional,
  IsInt,
  Min,
  Max,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateRecurringBookingDto {
  @ApiProperty({ example: 'uuid-of-facility' })
  @IsUUID()
  facilityId: string;

  @ApiProperty({ example: '2026-12-15T09:00:00Z' })
  @IsDateString()
  startTime: string;

  @ApiProperty({ example: '2026-12-15T11:00:00Z' })
  @IsDateString()
  endTime: string;

  @ApiProperty({ example: 4, description: 'Number of weeks to repeat' })
  @IsInt()
  @Min(1)
  @Max(12)
  occurrences: number;

  @ApiPropertyOptional({ example: 'Weekly lab session' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  purpose?: string;
}
