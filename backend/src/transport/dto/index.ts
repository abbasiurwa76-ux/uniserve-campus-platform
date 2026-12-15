import {
  IsDateString,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { TransportStatus, VehicleType } from '../../common/enums';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { PHONE_REGEX, Trim } from '../../common/validation/validators';

export class CreateTransportRequestDto {
  @ApiProperty({ enum: VehicleType, example: VehicleType.VAN })
  @IsEnum(VehicleType)
  vehicleType: VehicleType;

  @ApiProperty({ example: 'Main Gate, Air University' })
  @Trim()
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  pickupLocation: string;

  @ApiProperty({ example: 'NUST H-12 (inter-university competition)' })
  @Trim()
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  destination: string;

  @ApiProperty({ example: '2026-12-20T08:30:00.000Z' })
  @IsDateString({}, { message: 'departureTime must be a valid date-time' })
  departureTime: string;

  @ApiPropertyOptional({ example: '2026-12-20T17:00:00.000Z' })
  @IsOptional()
  @IsDateString({}, { message: 'returnTime must be a valid date-time' })
  returnTime?: string;

  @ApiProperty({ example: 10, minimum: 1, maximum: 60 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(60)
  passengers: number;

  @ApiProperty({ example: 'Team travel for the ACM programming contest' })
  @Trim()
  @IsString()
  @MinLength(10, { message: 'Purpose must be at least 10 characters' })
  @MaxLength(1000)
  purpose: string;
}

export class ApproveTransportDto {
  @ApiProperty({ example: 'LEA-1234' })
  @Trim()
  @IsString()
  @Matches(/^[A-Za-z0-9 -]{3,30}$/, {
    message: 'Vehicle number must be 3-30 letters, digits or hyphens',
  })
  vehicleNumber: string;

  @ApiProperty({ example: 'Imran Shah' })
  @Trim()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  driverName: string;

  @ApiProperty({ example: '0300-1234567' })
  @Trim()
  @Matches(PHONE_REGEX, { message: 'Driver phone must be a valid number, e.g. 0300-1234567' })
  driverPhone: string;

  @ApiPropertyOptional({ example: 'Report 15 minutes early at Gate 2' })
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}

export class RejectTransportDto {
  @ApiProperty({ example: 'No vehicle available on that date' })
  @Trim()
  @IsString()
  @MinLength(5, { message: 'Please give a reason (at least 5 characters)' })
  @MaxLength(1000)
  reason: string;
}

export class QueryTransportDto extends PaginationDto {
  @ApiPropertyOptional({ enum: TransportStatus })
  @IsOptional()
  @IsEnum(TransportStatus)
  status?: TransportStatus;

  @ApiPropertyOptional({ enum: ['upcoming', 'past'] })
  @IsOptional()
  @IsIn(['upcoming', 'past'])
  when?: 'upcoming' | 'past';
}
