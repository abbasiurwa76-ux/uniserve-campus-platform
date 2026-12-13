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

  @ApiPropertyOptional({ enum: UserRole, default: UserRole.STUDENT })
  @IsOptional()
  @IsEnum(UserRole)
  role?: UserRole;
}
