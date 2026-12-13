import {
  IsString,
  IsInt,
  IsOptional,
  IsUUID,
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
  @MaxLength(50)
  courseCode: string;

  @ApiProperty({ example: 'Data Structures' })
  @IsString()
  @MaxLength(200)
  courseName: string;

  @ApiProperty({ example: 'Spring' })
  @IsString()
  @MaxLength(50)
  semester: string;

  @ApiProperty({ example: 2025 })
  @Type(() => Number)
  @IsInt()
  @Min(2000)
  @Max(2100)
  year: number;

  @ApiProperty({ example: 'https://storage.uniserve.edu/papers/cs301-mid.pdf' })
  @IsString()
  @MaxLength(500)
  fileUrl: string;

  @ApiPropertyOptional({ example: 'uuid-of-department' })
  @IsOptional()
  @IsUUID()
  departmentId?: string;

  @ApiPropertyOptional({ example: 'Includes solutions for Q1-Q5' })
  @IsOptional()
  @IsString()
  description?: string;
}
