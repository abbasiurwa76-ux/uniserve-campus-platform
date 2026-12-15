import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { NormalizeEmail } from '../../common/validation/validators';

export class LoginDto {
  @ApiProperty({ example: 'student@uniserve.edu' })
  @NormalizeEmail()
  @IsEmail({}, { message: 'A valid email address is required' })
  @MaxLength(100)
  email: string;

  @ApiProperty({ example: 'password123' })
  @IsString()
  @IsNotEmpty({ message: 'Password is required' })
  @MaxLength(128)
  password: string;
}
