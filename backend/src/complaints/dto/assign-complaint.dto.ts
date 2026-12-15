import { IsUUID, IsString, IsOptional, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Trim } from '../../common/validation/validators';

export class AssignComplaintDto {
  @ApiProperty({ example: 'uuid-of-officer' })
  @IsUUID('4')
  officerId: string;

  @ApiPropertyOptional({ example: 'Assigned to network specialist' })
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}

export class RouteComplaintDto {
  @ApiProperty({ description: 'Department that should handle the complaint' })
  @IsUUID('4')
  departmentId: string;

  @ApiPropertyOptional({ example: 'This is a network issue, forwarding to IT' })
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}
