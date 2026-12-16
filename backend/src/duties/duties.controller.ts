import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserRole } from '../common/enums';
import type { AuthUser } from '../common/types/auth-user';
import { DutiesService } from './duties.service';
import { CreateDutyDto, QueryDutiesDto, UpdateDutyStatusDto } from './dto';

const ASSIGNERS = [UserRole.ADMIN, UserRole.FACULTY];

@ApiTags('Officer duties')
@ApiBearerAuth()
@Controller('duties')
export class DutiesController {
  constructor(private readonly duties: DutiesService) {}

  @Get('officers')
  @Roles(...ASSIGNERS)
  @ApiOperation({ summary: 'Department officers you can assign duties to, with open load' })
  officers() {
    return this.duties.officers();
  }

  @Post()
  @Roles(...ASSIGNERS)
  @ApiOperation({ summary: 'Assign a duty to a department officer (admin / faculty)' })
  create(@Body() dto: CreateDutyDto, @CurrentUser() user: AuthUser) {
    return this.duties.create(dto, user);
  }

  @Get()
  @Roles(UserRole.ADMIN, UserRole.FACULTY, UserRole.DEPARTMENT_OFFICER)
  @ApiOperation({ summary: 'Officer: my duties. Faculty: what I assigned. Admin: all.' })
  list(@Query() query: QueryDutiesDto, @CurrentUser() user: AuthUser) {
    return this.duties.list(query, user);
  }

  @Patch(':id/status')
  @Roles(UserRole.DEPARTMENT_OFFICER)
  @ApiOperation({ summary: 'Officer starts or completes a duty' })
  updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateDutyStatusDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.duties.updateStatus(id, dto, user);
  }

  @Patch(':id/cancel')
  @Roles(...ASSIGNERS)
  @ApiOperation({ summary: 'Cancel a duty you assigned (admins: any)' })
  cancel(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser) {
    return this.duties.cancel(id, user);
  }
}
