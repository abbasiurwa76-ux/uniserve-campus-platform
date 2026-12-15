import {
  IsString,
  IsInt,
  IsDateString,
  IsOptional,
  IsEnum,
  IsBoolean,
  IsNumber,
  MinLength,
  MaxLength,
  Min,
  Max,
  Matches,
  IsUrl,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { EventStatus, VenueType } from '../../common/enums';
import { SAFE_IMAGE_DATA_URL_REGEX } from '../../common/validation/validators';

const POSTER_REGEX = new RegExp(`(${SAFE_IMAGE_DATA_URL_REGEX.source})|(^https://[^\\s]+$)`, 'i');

export class UpdateEventDto {
  @ApiPropertyOptional({ example: 'Tech Career Fair 2026' })
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  title?: string;

  @ApiPropertyOptional({ example: 'Updated description' })
  @IsOptional()
  @IsString()
  @MinLength(10)
  @MaxLength(5000)
  description?: string;

  @ApiPropertyOptional({ example: 'Main Auditorium' })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  location?: string;

  @ApiPropertyOptional({ example: 'Islamabad' })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  city?: string;

  @ApiPropertyOptional({ enum: VenueType })
  @IsOptional()
  @IsEnum(VenueType)
  venueType?: VenueType;

  @ApiPropertyOptional({ example: '2026-04-15T09:00:00Z' })
  @IsOptional()
  @IsDateString()
  startTime?: string;

  @ApiPropertyOptional({ example: '2026-04-15T17:00:00Z' })
  @IsOptional()
  @IsDateString()
  endTime?: string;

  @ApiPropertyOptional({ example: 250 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100000)
  capacity?: number;

  @ApiPropertyOptional({ enum: EventStatus })
  @IsOptional()
  @IsEnum(EventStatus)
  status?: EventStatus;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  isPaid?: boolean;

  @ApiPropertyOptional({ example: 500 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(1000000)
  feeAmount?: number;

  @ApiPropertyOptional({ example: 'UNISERVE-RAAST-001' })
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(100)
  raastMerchantId?: string | null;

  @ApiPropertyOptional({
    description: 'Poster image as data:image/...;base64 (max ~2MB) or https URL',
  })
  @IsOptional()
  @IsString()
  @MaxLength(2_800_000, { message: 'Poster is too large (max 2 MB)' })
  @Matches(POSTER_REGEX, {
    message: 'Poster must be a PNG, JPG, GIF or WEBP image or an https link',
  })
  posterUrl?: string | null;

  @ApiPropertyOptional({
    example: 'https://forms.gle/example',
    description: 'Registration or info link',
  })
  @IsOptional()
  @IsUrl(
    { protocols: ['https', 'http'], require_protocol: true },
    { message: 'Link must be a full URL starting with https://' },
  )
  @MaxLength(500)
  externalLink?: string | null;
}
