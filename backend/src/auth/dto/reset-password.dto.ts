import { IsString, IsEmail, Matches, MaxLength, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import {
  NormalizeEmail,
  STRONG_PASSWORD_MESSAGE,
  STRONG_PASSWORD_REGEX,
} from '../../common/validation/validators';

export class RequestPasswordResetDto {
  @ApiProperty({ example: 'student@uniserve.edu' })
  @NormalizeEmail()
  @IsEmail()
  @MaxLength(100)
  email: string;
}

export class ResetPasswordDto {
  @ApiProperty({ description: 'Token from the reset link' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  token: string;

  @ApiProperty({ example: 'NewPassword123' })
  @IsString()
  @Matches(STRONG_PASSWORD_REGEX, { message: STRONG_PASSWORD_MESSAGE })
  newPassword: string;
}
