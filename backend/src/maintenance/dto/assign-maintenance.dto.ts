import { IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AssignMaintenanceDto {
  @ApiProperty({ example: 'uuid-of-assignee' })
  @IsUUID()
  assignedToId: string;
}
