import { IsOptional, IsEnum, IsUUID, IsString, MaxLength, IsIn } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { ComplaintStatus, Priority } from '../../common/enums';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { Trim } from '../../common/validation/validators';

export const COMPLAINT_SORT_FIELDS = ['createdAt', 'updatedAt', 'priority', 'status'] as const;

export class QueryComplaintsDto extends PaginationDto {
  @ApiPropertyOptional({ enum: ComplaintStatus })
  @IsOptional()
  @IsEnum(ComplaintStatus)
  status?: ComplaintStatus;

  @ApiPropertyOptional({ enum: Priority })
  @IsOptional()
  @IsEnum(Priority)
  priority?: Priority;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  departmentId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  assignedToId?: string;

  @ApiPropertyOptional({ description: 'Only complaints awaiting manual routing (admin)' })
  @IsOptional()
  @Transform(({ obj, key }) => obj[key] === 'true' || obj[key] === true)
  unrouted?: boolean;

  @ApiPropertyOptional({ example: 'wifi' })
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  search?: string;

  @ApiPropertyOptional({ enum: COMPLAINT_SORT_FIELDS })
  @IsOptional()
  @IsIn(COMPLAINT_SORT_FIELDS as unknown as string[])
  sortBy?: string;
}
