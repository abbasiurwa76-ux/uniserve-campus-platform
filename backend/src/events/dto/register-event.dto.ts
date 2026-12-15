import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsString, Matches, Max, Min } from 'class-validator';
import {
  PERSON_NAME_MESSAGE,
  PERSON_NAME_REGEX,
  PHONE_REGEX,
  Trim,
} from '../../common/validation/validators';

export const MAX_TICKETS_PER_REGISTRATION = 5;

export class RegisterEventDto {
  @ApiProperty({ example: 'Muhammad Farooq', description: 'Name printed on the ticket' })
  @Trim()
  @IsString()
  @Matches(PERSON_NAME_REGEX, { message: PERSON_NAME_MESSAGE })
  attendeeName: string;

  @ApiProperty({ example: '0300-1234567' })
  @Trim()
  @IsString()
  @Matches(PHONE_REGEX, { message: 'Enter a valid phone number, e.g. 0300-1234567' })
  attendeePhone: string;

  @ApiProperty({ example: 2, minimum: 1, maximum: MAX_TICKETS_PER_REGISTRATION })
  @Type(() => Number)
  @IsInt({ message: 'Ticket quantity must be a whole number' })
  @Min(1, { message: 'Book at least 1 ticket' })
  @Max(MAX_TICKETS_PER_REGISTRATION, {
    message: `You can book at most ${MAX_TICKETS_PER_REGISTRATION} tickets at once`,
  })
  ticketQuantity: number;
}
