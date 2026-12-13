import { IsString, IsOptional, IsEnum, MaxLength, MinLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Priority } from '../../common/enums';

export class CreateComplaintDto {
  @ApiProperty({ example: 'WiFi not working in Computer Lab 3' })
  @IsString()
  @MinLength(10)
  @MaxLength(200)
  title: string;

  @ApiProperty({
    example: 'The WiFi connection keeps dropping every few minutes, making it impossible to attend online lectures.',
  })
  @IsString()
  @MinLength(20)
  description: string;

  @ApiPropertyOptional({ enum: Priority, default: Priority.MEDIUM })
  @IsOptional()
  @IsEnum(Priority)
  priority?: Priority;

  @ApiPropertyOptional({ example: 'uuid-of-department' })
  @IsOptional()
  @IsString()
  departmentId?: string; // Manual department selection (overrides AI)
}
