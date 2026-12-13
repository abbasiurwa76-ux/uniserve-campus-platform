import {
  IsString,
  IsInt,
  IsDateString,
  IsOptional,
  IsEnum,
  MinLength,
  MaxLength,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { EventStatus } from '../../common/enums';

export class CreateEventDto {
  @ApiProperty({ example: 'Tech Career Fair 2026' })
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  title: string;

  @ApiProperty({ example: 'Meet recruiters from top tech companies.' })
  @IsString()
  @MinLength(10)
  description: string;

  @ApiProperty({ example: 'Main Auditorium' })
  @IsString()
  @MaxLength(200)
  location: string;

  @ApiProperty({ example: '2026-04-15T09:00:00Z' })
  @IsDateString()
  startTime: string;

  @ApiProperty({ example: '2026-04-15T17:00:00Z' })
  @IsDateString()
  endTime: string;

  @ApiProperty({ example: 200 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  capacity: number;

  @ApiPropertyOptional({ enum: EventStatus, default: EventStatus.UPCOMING })
  @IsOptional()
  @IsEnum(EventStatus)
  status?: EventStatus;
}
