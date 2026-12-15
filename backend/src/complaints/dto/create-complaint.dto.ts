import { IsString, IsOptional, IsEnum, IsUUID, MaxLength, MinLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Priority } from '../../common/enums';
import { Trim } from '../../common/validation/validators';

export class CreateComplaintDto {
  @ApiProperty({ example: 'WiFi not working in Computer Lab 3' })
  @Trim()
  @IsString()
  @MinLength(5, { message: 'Title must be at least 5 characters' })
  @MaxLength(200)
  title: string;

  @ApiProperty({
    example:
      'The WiFi connection keeps dropping every few minutes, making it impossible to attend online lectures.',
  })
  @Trim()
  @IsString()
  @MinLength(20, { message: 'Description must be at least 20 characters' })
  @MaxLength(5000)
  description: string;

  @ApiPropertyOptional({ example: 'Block C, Lab 3' })
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(200)
  location?: string;

  @ApiPropertyOptional({ enum: Priority, default: Priority.MEDIUM })
  @IsOptional()
  @IsEnum(Priority)
  priority?: Priority;

  @ApiPropertyOptional({
    description: 'Leave empty to let the AI classifier route the complaint',
  })
  @IsOptional()
  @IsUUID('4')
  departmentId?: string;
}
