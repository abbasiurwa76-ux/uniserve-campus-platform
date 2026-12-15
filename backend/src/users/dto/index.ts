import {
  IsBoolean,
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  IsNotEmpty,
  ValidateIf,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional, PartialType, PickType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { UserRole } from '../../common/enums';
import { PaginationDto } from '../../common/dto/pagination.dto';
import {
  NormalizeEmail,
  Trim,
  PERSON_NAME_MESSAGE,
  PERSON_NAME_REGEX,
  REGISTRATION_ID_REGEX,
  STRONG_PASSWORD_MESSAGE,
  STRONG_PASSWORD_REGEX,
} from '../../common/validation/validators';

export class CreateUserDto {
  @ApiProperty({ example: 'Ali Khan' })
  @Trim()
  @IsString()
  @Matches(PERSON_NAME_REGEX, { message: PERSON_NAME_MESSAGE })
  name: string;

  @ApiProperty({ example: 'ali.khan@uniserve.edu' })
  @NormalizeEmail()
  @IsEmail({}, { message: 'A valid email address is required' })
  @MaxLength(100)
  email: string;

  @ApiProperty({ example: 'Password123' })
  @IsString()
  @Matches(STRONG_PASSWORD_REGEX, { message: STRONG_PASSWORD_MESSAGE })
  password: string;

  @ApiProperty({ enum: UserRole })
  @IsEnum(UserRole)
  role: UserRole;

  @ApiPropertyOptional({ description: 'Required for DEPARTMENT_OFFICER' })
  @ValidateIf((o) => o.role === UserRole.DEPARTMENT_OFFICER || o.departmentId !== undefined)
  @IsUUID('4', { message: 'A department is required for department officers' })
  departmentId?: string;

  @ApiPropertyOptional({ example: '242751' })
  @IsOptional()
  @Trim()
  @Matches(REGISTRATION_ID_REGEX, {
    message: 'Registration ID must be 4-20 letters, digits or hyphens',
  })
  registrationId?: string;
}

/** Admin update: everything except the password (users change their own). */
export class UpdateUserDto extends PartialType(
  PickType(CreateUserDto, ['name', 'role', 'registrationId'] as const),
) {
  @ApiPropertyOptional({ nullable: true, description: 'null removes the department' })
  @IsOptional()
  @ValidateIf((o) => o.departmentId !== null)
  @IsUUID('4')
  departmentId?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateProfileDto {
  @ApiProperty({ example: 'Muhammad Farooq' })
  @Trim()
  @IsString()
  @Matches(PERSON_NAME_REGEX, { message: PERSON_NAME_MESSAGE })
  name: string;
}

export class ChangePasswordDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty({ message: 'Current password is required' })
  @MaxLength(128)
  currentPassword: string;

  @ApiProperty({ example: 'NewPassword123' })
  @IsString()
  @Matches(STRONG_PASSWORD_REGEX, { message: STRONG_PASSWORD_MESSAGE })
  newPassword: string;
}

export class QueryUsersDto extends PaginationDto {
  @ApiPropertyOptional({ description: 'Search name, email or registration ID' })
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  search?: string;

  @ApiPropertyOptional({ enum: UserRole })
  @IsOptional()
  @IsEnum(UserRole)
  role?: UserRole;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  departmentId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ obj, key }) =>
    obj[key] === 'true' ? true : obj[key] === 'false' ? false : obj[key],
  )
  @IsBoolean()
  isActive?: boolean;
}

export class QueryStaffDto {
  @ApiPropertyOptional({ description: 'Limit to officers of one department' })
  @IsOptional()
  @IsUUID('4')
  departmentId?: string;
}
