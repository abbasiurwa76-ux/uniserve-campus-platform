import { IsUUID, IsString, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class AssignComplaintDto {
  @ApiProperty({ example: 'uuid-of-officer' })
  @IsUUID()
  officerId: string;

  @ApiPropertyOptional({ example: 'Assigned to network specialist' })
  @IsOptional()
  @IsString()
  notes?: string;
}
