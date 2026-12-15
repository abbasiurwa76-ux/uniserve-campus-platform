import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { Trim } from '../../common/validation/validators';

export class CreatePaperCommentDto {
  @ApiProperty({ example: 'Is the answer to this one 42 or 24?', minLength: 3, maxLength: 1000 })
  @Trim()
  @IsString()
  @MinLength(3, { message: 'Comment must be at least 3 characters' })
  @MaxLength(1000, { message: 'Comment must be at most 1000 characters' })
  content: string;

  @ApiPropertyOptional({ example: 'Q3(b)', description: 'Which question the comment is about' })
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(20)
  @Matches(/^[A-Za-z0-9 ().-]{1,20}$/, {
    message: 'Question number may contain letters, numbers, spaces, brackets, dots and hyphens',
  })
  questionRef?: string;
}
