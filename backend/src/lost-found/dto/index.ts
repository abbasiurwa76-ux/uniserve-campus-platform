import {
  IsDateString,
  IsEnum,
  IsIn,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
  Validate,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { LostFoundCategory, LostFoundStatus, LostFoundType } from '../../common/enums';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { SAFE_IMAGE_DATA_URL_REGEX, Trim } from '../../common/validation/validators';

/** The date an item was lost/found: not in the future and at most a year ago. */
@ValidatorConstraint({ name: 'isRecentPastDate', async: false })
export class IsRecentPastDate implements ValidatorConstraintInterface {
  validate(value: unknown) {
    if (typeof value !== 'string') return false;
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return false;
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    const yearAgo = new Date();
    yearAgo.setFullYear(yearAgo.getFullYear() - 1);
    return date <= today && date >= yearAgo;
  }
  defaultMessage() {
    return 'Date must be today or within the past year';
  }
}

export class CreateLostFoundDto {
  @ApiProperty({ enum: LostFoundType })
  @IsEnum(LostFoundType)
  type: LostFoundType;

  @ApiProperty({ example: 'Black HP laptop bag' })
  @Trim()
  @IsString()
  @MinLength(3, { message: 'Title must be at least 3 characters' })
  @MaxLength(150)
  title: string;

  @ApiProperty({ example: 'Contains a charger and a blue notebook with my name.' })
  @Trim()
  @IsString()
  @MinLength(10, { message: 'Description must be at least 10 characters' })
  @MaxLength(2000)
  description: string;

  @ApiProperty({ enum: LostFoundCategory })
  @IsEnum(LostFoundCategory)
  category: LostFoundCategory;

  @ApiProperty({ example: 'Library, 2nd floor' })
  @Trim()
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  location: string;

  @ApiProperty({ example: '2026-12-10' })
  @IsDateString({}, { message: 'occurredOn must be a valid date (YYYY-MM-DD)' })
  @Validate(IsRecentPastDate)
  occurredOn: string;

  @ApiPropertyOptional({ description: 'Optional photo as data:image/...;base64 (max ~2MB)' })
  @IsOptional()
  @IsString()
  @MaxLength(2_800_000, { message: 'Image is too large (max 2 MB)' })
  @Matches(SAFE_IMAGE_DATA_URL_REGEX, { message: 'Image must be a PNG, JPG, GIF or WEBP file' })
  imageUrl?: string;
}

export class ClaimLostFoundDto {
  @ApiProperty({
    example: 'It is mine - it has a sticker of Air University on the back and my ID card inside.',
    description: 'Proof of ownership (for FOUND items) or where it was found (for LOST items)',
  })
  @Trim()
  @IsString()
  @MinLength(15, {
    message: 'Please give at least 15 characters of detail so the owner can verify',
  })
  @MaxLength(1000)
  message: string;
}

export class ResolveClaimDto {
  @ApiProperty({ enum: ['APPROVE', 'REJECT'] })
  @IsIn(['APPROVE', 'REJECT'])
  decision: 'APPROVE' | 'REJECT';
}

export class QueryLostFoundDto extends PaginationDto {
  @ApiPropertyOptional({ enum: LostFoundType })
  @IsOptional()
  @IsEnum(LostFoundType)
  type?: LostFoundType;

  @ApiPropertyOptional({ enum: LostFoundCategory })
  @IsOptional()
  @IsEnum(LostFoundCategory)
  category?: LostFoundCategory;

  @ApiPropertyOptional({ enum: LostFoundStatus })
  @IsOptional()
  @IsEnum(LostFoundStatus)
  status?: LostFoundStatus;

  @ApiPropertyOptional({ description: 'Only items I reported or claimed' })
  @IsOptional()
  @Transform(({ obj, key }) => obj[key] === 'true' || obj[key] === true)
  mine?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  search?: string;
}
