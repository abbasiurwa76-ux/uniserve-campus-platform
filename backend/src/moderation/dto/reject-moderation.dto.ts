import { IsString, MinLength, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RejectModerationDto {
  @ApiProperty({ example: 'Content violates campus posting guidelines' })
  @IsString()
  @MinLength(3)
  @MaxLength(1000)
  reason: string;
}
