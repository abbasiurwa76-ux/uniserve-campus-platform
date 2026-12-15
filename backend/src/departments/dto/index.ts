import {
  IsBoolean,
  IsEmail,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { NormalizeEmail, PHONE_REGEX, Trim } from '../../common/validation/validators';

export class CreateDepartmentDto {
  @ApiProperty({ example: 'Library Services' })
  @Trim()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name: string;

  @ApiPropertyOptional({ example: 'LIBRARY', description: 'Upper-case workflow code' })
  @IsOptional()
  @Trim()
  @Matches(/^[A-Z][A-Z0-9_]{1,29}$/, {
    message: 'Code must be 2-30 upper-case letters, digits or underscores',
  })
  code?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @ApiPropertyOptional({ example: 'library@uniserve.edu' })
  @IsOptional()
  @NormalizeEmail()
  @IsEmail()
  @MaxLength(100)
  email?: string;

  @ApiPropertyOptional({ example: '051-1234567' })
  @IsOptional()
  @Trim()
  @Matches(PHONE_REGEX, { message: 'Phone must be a valid number, e.g. 051-1234567' })
  phone?: string;
}

export class UpdateDepartmentDto extends PartialType(CreateDepartmentDto) {
  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
