import { IsString, MaxLength, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ClassifyComplaintDto {
  @ApiProperty({ example: 'WiFi not working in lab' })
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  title: string;

  @ApiProperty({ example: 'The internet connection keeps dropping every few minutes' })
  @IsString()
  @MinLength(10)
  @MaxLength(5000)
  description: string;
}
