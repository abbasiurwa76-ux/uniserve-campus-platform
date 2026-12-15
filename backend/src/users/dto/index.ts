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
  IsInt,
  Min,
  Max,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional, PartialType, PickType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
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
  PHONE_REGEX,
  SAFE_IMAGE_DATA_URL_REGEX,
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
  @ApiPropertyOptional({ example: 'Muhammad Farooq' })
  @IsOptional()
  @Trim()
  @IsString()
  @Matches(PERSON_NAME_REGEX, { message: PERSON_NAME_MESSAGE })
  name?: string;

  @ApiPropertyOptional({ example: '0300-1234567', description: 'Empty string clears it' })
  @IsOptional()
  @Trim()
  @ValidateIf((_, v) => v !== '')
  @Matches(PHONE_REGEX, { message: 'Enter a valid phone number, e.g. 0300-1234567' })
  phone?: string;

  @ApiPropertyOptional({ example: 'BS Computer Science' })
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  @ValidateIf((_, v) => v !== '')
  @Matches(/^[\p{L}0-9 .&()/,-]{2,100}$/u, {
    message: 'Programme may contain letters, numbers and basic punctuation',
  })
  program?: string;

  @ApiPropertyOptional({ example: 5, minimum: 1, maximum: 12, nullable: true })
  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @Type(() => Number)
  @IsInt({ message: 'Semester must be a whole number' })
  @Min(1, { message: 'Semester must be between 1 and 12' })
  @Max(12, { message: 'Semester must be between 1 and 12' })
  semester?: number | null;

  @ApiPropertyOptional({ example: 'Interested in web development and robotics.' })
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(500, { message: 'Bio must be at most 500 characters' })
  bio?: string;

  @ApiPropertyOptional({
    description: 'Profile photo as data:image/...;base64 (max ~300KB) or empty to remove',
  })
  @IsOptional()
  @IsString()
  @MaxLength(400_000, { message: 'Photo is too large; use an image under 300 KB' })
  @ValidateIf((_, v) => v !== '')
  @Matches(SAFE_IMAGE_DATA_URL_REGEX, { message: 'Photo must be a PNG, JPG, GIF or WEBP image' })
  avatarUrl?: string;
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
