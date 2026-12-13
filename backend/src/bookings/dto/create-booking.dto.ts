import { IsUUID, IsDateString, IsString, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateBookingDto {
  @ApiProperty({ example: 'uuid-of-facility' })
  @IsUUID()
  facilityId: string;

  @ApiProperty({ example: '2026-12-15T09:00:00Z' })
  @IsDateString()
  startTime: string;

  @ApiProperty({ example: '2026-12-15T11:00:00Z' })
  @IsDateString()
  endTime: string;

  @ApiPropertyOptional({ example: 'Team meeting for project presentation' })
  @IsOptional()
  @IsString()
  purpose?: string;
}
