import { IsJWT, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class GoogleLoginDto {
  @ApiProperty({ description: 'ID token ("credential") returned by Google Identity Services' })
  @IsJWT()
  @MaxLength(4096)
  credential: string;
}
