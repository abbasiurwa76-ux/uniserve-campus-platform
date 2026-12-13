import { IsString, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ClassifyComplaintDto {
  @ApiProperty({ example: 'WiFi not working in lab' })
  @IsString()
  @MinLength(5)
  title: string;

  @ApiProperty({
    example: 'The internet connection keeps dropping every few minutes',
  })
  @IsString()
  @MinLength(10)
  description: string;
}
