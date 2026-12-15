import { IsString, MaxLength, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Trim } from '../../common/validation/validators';

export class ReopenComplaintDto {
  @ApiProperty({ example: 'The issue has occurred again.' })
  @Trim()
  @IsString()
  @MinLength(10, { message: 'Please explain why in at least 10 characters' })
  @MaxLength(1000)
  reason: string;
}
