import {
  IsDateString,
  IsEnum,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Priority } from '../../common/enums';
import { Trim } from '../../common/validation/validators';
import { DutyStatus } from '../../database/entities/officer-duty.entity';

export class CreateDutyDto {
  @ApiProperty({ description: 'The department officer who should do it' })
  @IsUUID()
  assignedToId: string;

  @ApiProperty({ example: 'Check projector in Lecture Hall 3 before Monday' })
  @Trim()
  @IsString()
  @MinLength(5)
  @MaxLength(150)
  title: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(2000)
  details?: string;

  @ApiPropertyOptional({ enum: Priority })
  @IsOptional()
  @IsEnum(Priority)
  priority?: Priority;

  @ApiPropertyOptional({ description: 'ISO date-time; must be in the future' })
  @IsOptional()
  @IsDateString()
  dueAt?: string;
}

export class UpdateDutyStatusDto {
  @ApiProperty({ enum: [DutyStatus.IN_PROGRESS, DutyStatus.DONE] })
  @IsIn([DutyStatus.IN_PROGRESS, DutyStatus.DONE])
  status: DutyStatus.IN_PROGRESS | DutyStatus.DONE;

  @ApiPropertyOptional({ description: 'Progress or completion note for whoever assigned it' })
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(1000)
  note?: string;
}

export class QueryDutiesDto {
  @ApiPropertyOptional({ enum: DutyStatus })
  @IsOptional()
  @IsEnum(DutyStatus)
  status?: DutyStatus;
}
