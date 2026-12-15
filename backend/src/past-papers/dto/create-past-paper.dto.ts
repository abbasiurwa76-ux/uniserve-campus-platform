import {
  IsString,
  IsInt,
  IsOptional,
  IsUUID,
  MinLength,
  MaxLength,
  Min,
  Max,
  Validate,
  ValidatorConstraint,
  ValidatorConstraintInterface,
  ValidationArguments,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

@ValidatorConstraint({ name: 'isFileUrlOrDataUrl', async: false })
export class IsFileUrlOrDataUrlConstraint implements ValidatorConstraintInterface {
  validate(value: unknown): boolean {
    if (value == null || value === '') return true;
    if (typeof value !== 'string') return false;
    if (value.length > 8_000_000) return false;
    return (
      // Only raster images and PDFs: SVG (data:image/svg+xml) can carry scripts.
      /^https?:\/\/[^\s<>"']+$/i.test(value) ||
      /^data:image\/(png|jpe?g|gif|webp);base64,/i.test(value) ||
      /^data:application\/pdf;base64,/i.test(value)
    );
  }

  defaultMessage(_args: ValidationArguments): string {
    return 'File must be a PNG, JPG, GIF, WEBP or PDF upload, or an http(s) link';
  }
}

export class CreatePastPaperDto {
  @ApiProperty({ example: 'CS301 Midterm Spring 2025' })
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  title: string;

  @ApiProperty({ example: 'CS301' })
  @IsString()
  @MinLength(2)
  @MaxLength(50)
  courseCode: string;

  @ApiProperty({ example: 'Data Structures' })
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  courseName: string;

  @ApiProperty({ example: 'Spring' })
  @IsString()
  @MinLength(2)
  @MaxLength(50)
  semester: string;

  @ApiProperty({ example: 2025 })
  @Type(() => Number)
  @IsInt()
  @Min(2000)
  @Max(2100)
  year: number;

  @ApiPropertyOptional({
    example: 'https://storage.uniserve.edu/papers/cs301-mid.pdf',
    description:
      'HTTP(S) URL or base64 data URL (data:image/... or data:application/pdf;base64,...)',
  })
  @IsOptional()
  @IsString()
  @MaxLength(8_000_000)
  @Validate(IsFileUrlOrDataUrlConstraint)
  fileUrl?: string;

  @ApiPropertyOptional({ example: 'uuid-of-department' })
  @IsOptional()
  @IsUUID()
  departmentId?: string;

  @ApiPropertyOptional({ example: 'Includes solutions for Q1-Q5' })
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  description?: string;
}
