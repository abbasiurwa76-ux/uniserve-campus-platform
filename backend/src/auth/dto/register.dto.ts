import { IsEmail, IsString, MinLength, IsOptional, IsEnum } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { UserRole } from '../../common/enums';

export class RegisterDto {
  @ApiProperty({ example: 'Muhammad Farooq' })
  @IsString()
  name: string;

  @ApiProperty({ example: 'student@uniserve.edu' })
  @IsEmail()
  email: string;

  @ApiPropertyOptional({ example: '242751' })
  @IsOptional()
  @IsString()
  registrationId?: string;

  @ApiProperty({ example: 'Password123!' })
  @IsString()
  @MinLength(8)
  password: string;

  /**
   * Ignored on public register — always forced to STUDENT.
   * Only an authenticated ADMIN may set a non-STUDENT role (via admin user APIs).
   */
  @ApiPropertyOptional({
    enum: UserRole,
    default: UserRole.STUDENT,
    description: 'Ignored on public register; always STUDENT',
  })
  @IsOptional()
  @IsEnum(UserRole)
  role?: UserRole;
}
