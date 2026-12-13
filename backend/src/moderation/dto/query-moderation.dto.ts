import { IsEnum, IsOptional } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { ModerationStatus } from '../../common/enums';

export class QueryModerationDto {
  @ApiPropertyOptional({
    enum: [
      ModerationStatus.PENDING,
      ModerationStatus.AI_APPROVED,
      ModerationStatus.SPAM,
    ],
  })
  @IsOptional()
  @IsEnum(ModerationStatus)
  status?: ModerationStatus;
}
