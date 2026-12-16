import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { TransportService } from './transport.service';
import {
  ApproveTransportDto,
  CreateTransportRequestDto,
  QueryTransportDto,
  RejectTransportDto,
} from './dto';
import { Roles, MembersOnly } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserRole } from '../common/enums';
import { AuthUser } from '../common/types/auth-user';

const STAFF = [UserRole.ADMIN, UserRole.DEPARTMENT_OFFICER];

@ApiTags('Transport')
@ApiBearerAuth()
@Controller('transport')
export class TransportController {
  constructor(private readonly transportService: TransportService) {}

  @Post()
  @MembersOnly()
  @ApiOperation({ summary: 'Request a campus vehicle' })
  @ApiResponse({ status: 201, description: 'Request submitted to the Transport department' })
  @ApiResponse({ status: 400, description: 'Invalid times, notice period or capacity' })
  create(@Body() dto: CreateTransportRequestDto, @CurrentUser() user: AuthUser) {
    return this.transportService.create(dto, user);
  }

  @Get()
  @ApiOperation({ summary: 'My requests, or the full queue for Transport officers / admins' })
  findAll(@Query() query: QueryTransportDto, @CurrentUser() user: AuthUser) {
    return this.transportService.findAll(query, user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Request details' })
  findOne(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser) {
    return this.transportService.findOne(id, user);
  }

  @Patch(':id/approve')
  @Roles(...STAFF)
  @ApiOperation({ summary: 'Approve and allocate vehicle + driver (Transport dept)' })
  @ApiResponse({ status: 403, description: 'Not a Transport officer' })
  approve(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ApproveTransportDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.transportService.approve(id, dto, user);
  }

  @Patch(':id/reject')
  @Roles(...STAFF)
  @ApiOperation({ summary: 'Reject with a reason (Transport dept)' })
  reject(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RejectTransportDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.transportService.reject(id, dto, user);
  }

  @Patch(':id/complete')
  @Roles(...STAFF)
  @ApiOperation({ summary: 'Mark trip completed (Transport dept)' })
  complete(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser) {
    return this.transportService.complete(id, user);
  }

  @Patch(':id/cancel')
  @ApiOperation({ summary: 'Cancel a pending/approved trip before departure' })
  cancel(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser) {
    return this.transportService.cancel(id, user);
  }
}
