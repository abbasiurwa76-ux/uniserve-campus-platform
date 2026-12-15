import { IsOptional, IsEnum, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { EventStatus } from '../../common/enums';
import { PaginationDto } from '../../common/dto/pagination.dto';

export class QueryEventsDto extends PaginationDto {
  @ApiPropertyOptional({ enum: EventStatus })
  @IsOptional()
  @IsEnum(EventStatus)
  status?: EventStatus;

  @ApiPropertyOptional({ example: 'career fair' })
  @IsOptional()
  @IsString()
  search?: string;
}
