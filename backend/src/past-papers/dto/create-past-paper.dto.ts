import {
  IsString,
  IsInt,
  IsOptional,
  IsUUID,
  IsUrl,
  MinLength,
  MaxLength,
  Min,
  Max,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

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
  })
  @IsOptional()
  @IsUrl({ require_protocol: true })
  @MaxLength(500)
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
