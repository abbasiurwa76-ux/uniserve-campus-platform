import { IsString, IsBoolean, IsOptional, MinLength, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Trim } from '../../common/validation/validators';

export class CreateCommentDto {
  @ApiProperty({ example: 'We are investigating this issue.' })
  @Trim()
  @IsString()
  @MinLength(2, { message: 'Comment must be at least 2 characters' })
  @MaxLength(2000)
  content: string;

  @ApiPropertyOptional({ example: false, default: false, description: 'Staff-only note' })
  @IsOptional()
  @IsBoolean()
  isInternal?: boolean;
}
