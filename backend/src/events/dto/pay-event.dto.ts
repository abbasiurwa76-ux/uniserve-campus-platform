import { IsOptional, IsString, MinLength, MaxLength, Matches } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Trim } from '../../common/validation/validators';

export class PayEventDto {
  @ApiProperty({
    example: 'RAAST-1712345678901',
    description: 'Raast transaction reference submitted by the student',
    minLength: 6,
    maxLength: 100,
  })
  @IsString()
  @MinLength(6, { message: 'Raast reference must be at least 6 characters' })
  @MaxLength(100, { message: 'Raast reference must be at most 100 characters' })
  @Matches(/^[A-Za-z0-9\-_/]+$/, {
    message: 'Raast reference may only contain letters, numbers, hyphens, underscores, and slashes',
  })
  raastReference: string;
}

export class RejectPaymentDto {
  @ApiPropertyOptional({ example: 'No matching Raast transaction found' })
  @IsOptional()
  @Trim()
  @IsString()
  @MinLength(3)
  @MaxLength(500)
  reason?: string;
}
