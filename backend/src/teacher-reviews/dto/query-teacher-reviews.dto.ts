import { IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationDto } from '../../common/dto/pagination.dto';

export class QueryTeacherReviewsDto extends PaginationDto {
  @ApiPropertyOptional({ example: 'Dr. Fatima Noor' })
  @IsOptional()
  @IsString()
  teacherName?: string;

  @ApiPropertyOptional({ example: 'Computer Science' })
  @IsOptional()
  @IsString()
  department?: string;

  @ApiPropertyOptional({ example: 'CS301' })
  @IsOptional()
  @IsString()
  courseCode?: string;
}
