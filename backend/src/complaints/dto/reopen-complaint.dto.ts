import { IsString, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ReopenComplaintDto {
  @ApiProperty({ example: 'The issue has occurred again.' })
  @IsString()
  @MinLength(10)
  reason: string;
}
