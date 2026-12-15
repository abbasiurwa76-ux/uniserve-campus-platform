import {
  IsString,
  IsInt,
  IsOptional,
  IsBoolean,
  MinLength,
  MaxLength,
  Min,
  Max,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class CreateTeacherReviewDto {
  @ApiProperty({ example: 'Dr. Fatima Noor' })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  teacherName: string;

  @ApiProperty({ example: 'Computer Science' })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  department: string;

  @ApiPropertyOptional({ example: 'CS301' })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(50)
  courseCode?: string;

  @ApiProperty({ example: 5, minimum: 1, maximum: 5 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  rating: number;

  @ApiProperty({ example: 'Clear explanations and helpful office hours.' })
  @IsString()
  @MinLength(5)
  @MaxLength(5000)
  comment: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isAnonymous?: boolean;
}
