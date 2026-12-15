import { IsEmail, IsString, IsOptional, Matches, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  NormalizeEmail,
  Trim,
  PERSON_NAME_MESSAGE,
  PERSON_NAME_REGEX,
  REGISTRATION_ID_REGEX,
  STRONG_PASSWORD_MESSAGE,
  STRONG_PASSWORD_REGEX,
} from '../../common/validation/validators';

/**
 * Public self-registration. There is deliberately no `role` field: public sign-ups
 * are always STUDENT accounts, and the global ValidationPipe (forbidNonWhitelisted)
 * rejects any attempt to send one. Staff accounts are created by an admin via /users.
 */
export class RegisterDto {
  @ApiProperty({ example: 'Muhammad Farooq' })
  @Trim()
  @IsString()
  @Matches(PERSON_NAME_REGEX, { message: PERSON_NAME_MESSAGE })
  name: string;

  @ApiProperty({ example: 'student@uniserve.edu' })
  @NormalizeEmail()
  @IsEmail({}, { message: 'A valid email address is required' })
  @MaxLength(100)
  email: string;

  @ApiPropertyOptional({ example: '242751' })
  @IsOptional()
  @Trim()
  @IsString()
  @Matches(REGISTRATION_ID_REGEX, {
    message: 'Registration ID must be 4-20 letters, digits or hyphens',
  })
  registrationId?: string;

  @ApiProperty({ example: 'Password123' })
  @IsString()
  @Matches(STRONG_PASSWORD_REGEX, { message: STRONG_PASSWORD_MESSAGE })
  password: string;
}
