import { IsString, Length } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RefreshTokenDto {
  @ApiProperty({ example: '4f3c...128 hex chars' })
  @IsString()
  @Length(20, 256)
  refreshToken: string;
}
