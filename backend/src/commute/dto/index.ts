import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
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
  ValidateNested,
} from 'class-validator';
import { ModerationStatus } from '../../common/enums';
import { PHONE_REGEX, Trim } from '../../common/validation/validators';
import { RidePostType } from '../../database/entities/ride-post.entity';

export const HHMM_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;
export const RIDE_DAYS = ['Mon-Fri', 'Mon-Sat', 'Daily', 'Weekends'] as const;

export class CreateRidePostDto {
  @ApiProperty({ enum: RidePostType, description: 'OFFER = I have seats, REQUEST = I need a ride' })
  @IsEnum(RidePostType, { message: 'type must be OFFER or REQUEST' })
  type: RidePostType;

  @ApiProperty({ example: 'Bahria Town Phase 7' })
  @Trim()
  @IsString()
  @MinLength(2, { message: 'From must be at least 2 characters' })
  @MaxLength(120)
  fromArea: string;

  @ApiProperty({ example: 'Air University (E-9)' })
  @Trim()
  @IsString()
  @MinLength(2, { message: 'To must be at least 2 characters' })
  @MaxLength(120)
  toArea: string;

  @ApiProperty({ example: '07:00', description: 'Morning departure, HH:mm 24h' })
  @Matches(HHMM_REGEX, { message: 'Departure time must be HH:mm, e.g. 07:00' })
  departureTime: string;

  @ApiPropertyOptional({ example: '16:00', description: 'Return departure, HH:mm 24h' })
  @IsOptional()
  @Transform(({ value }) => (value === '' ? undefined : value))
  @Matches(HHMM_REGEX, { message: 'Return time must be HH:mm, e.g. 16:00' })
  returnTime?: string;

  @ApiProperty({ enum: RIDE_DAYS, example: 'Mon-Fri' })
  @IsIn(RIDE_DAYS as unknown as string[], {
    message: `days must be one of ${RIDE_DAYS.join(', ')}`,
  })
  days: string;

  @ApiProperty({ example: 2, description: 'Free seats (offer) or seats needed (request)' })
  @Type(() => Number)
  @IsInt()
  @Min(1, { message: 'At least 1 seat' })
  @Max(8, { message: 'At most 8 seats' })
  seats: number;

  @ApiProperty({ example: '0300-1234567' })
  @Trim()
  @Matches(PHONE_REGEX, { message: 'Enter a valid phone number, e.g. 0300-1234567' })
  contactPhone: string;

  @ApiPropertyOptional({ example: 'White Suzuki Cultus' })
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(80)
  vehicle?: string;

  @ApiPropertyOptional({ example: 5000, description: 'Monthly share in PKR' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100000)
  costPerMonth?: number;

  @ApiPropertyOptional({ example: 'Female students only, AC car' })
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(500)
  notes?: string;
}

export class QueryRidePostsDto {
  @ApiPropertyOptional({ enum: RidePostType })
  @IsOptional()
  @IsEnum(RidePostType)
  type?: RidePostType;

  @ApiPropertyOptional({ description: 'Area text to match in from/to' })
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  area?: string;

  @ApiPropertyOptional({ description: 'Only my own posts (all statuses)' })
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  mine?: boolean;
}

export class ReviewRidePostDto {
  @ApiProperty({ enum: ['APPROVE', 'REJECT'] })
  @IsIn(['APPROVE', 'REJECT'])
  decision: 'APPROVE' | 'REJECT';

  @ApiPropertyOptional({ example: 'Phone number looks invalid' })
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(500)
  reason?: string;
}

export class QueryPendingRidesDto {
  @ApiPropertyOptional({ enum: ModerationStatus })
  @IsOptional()
  @IsEnum(ModerationStatus)
  status?: ModerationStatus;
}

export class BusStopDto {
  @ApiProperty({ example: 'Faizabad' })
  @Trim()
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  stop: string;

  @ApiProperty({ example: '07:25' })
  @Matches(HHMM_REGEX, { message: 'Stop time must be HH:mm' })
  time: string;
}

export class CreateBusRouteDto {
  @ApiProperty({ example: '5' })
  @Trim()
  @Matches(/^[A-Za-z0-9-]{1,10}$/, { message: 'Route number: letters, digits or hyphen (max 10)' })
  routeNumber: string;

  @ApiProperty({ example: 'PWD / Police Foundation' })
  @Trim()
  @IsString()
  @MinLength(3)
  @MaxLength(120)
  name: string;

  @ApiProperty({ type: [BusStopDto] })
  @IsArray()
  @ArrayMinSize(2, { message: 'A route needs at least 2 stops' })
  @ArrayMaxSize(25)
  @ValidateNested({ each: true })
  @Type(() => BusStopDto)
  stops: BusStopDto[];

  @ApiProperty({ example: '16:15' })
  @Matches(HHMM_REGEX, { message: 'Return departure must be HH:mm' })
  returnDeparture: string;

  @ApiPropertyOptional({ example: 'Mon-Fri' })
  @IsOptional()
  @IsIn(RIDE_DAYS as unknown as string[])
  operatingDays?: string;

  @ApiPropertyOptional({ example: 'RIM-1105' })
  @IsOptional()
  @Trim()
  @Matches(/^[A-Za-z0-9 -]{2,20}$/, { message: 'Vehicle number looks invalid' })
  vehicleNumber?: string;

  @ApiPropertyOptional({ example: 45 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  seats?: number;

  @ApiPropertyOptional({ example: 6500 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100000)
  farePerMonth?: number;

  @ApiPropertyOptional({ example: '051-1234570' })
  @IsOptional()
  @Trim()
  @Matches(PHONE_REGEX, { message: 'Enter a valid phone number' })
  contactPhone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(300)
  notes?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateBusRouteDto extends PartialType(CreateBusRouteDto) {}
