import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { EventsService } from './events.service';
import { CreateEventDto, UpdateEventDto, QueryEventsDto } from './dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserRole } from '../common/enums';

@ApiTags('Events')
@Controller('events')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Post()
  @Roles(
    UserRole.STUDENT,
    UserRole.FACULTY,
    UserRole.DEPARTMENT_OFFICER,
    UserRole.ADMIN,
  )
  @ApiOperation({ summary: 'Create a campus event (moderated for non-admin)' })
  @ApiResponse({ status: 201, description: 'Event created successfully' })
  async create(
    @Body() createEventDto: CreateEventDto,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: UserRole,
  ) {
    return this.eventsService.create(createEventDto, userId, userRole);
  }

  @Get()
  @ApiOperation({ summary: 'List campus events (APPROVED only publicly)' })
  @ApiResponse({ status: 200, description: 'Returns paginated events' })
  async findAll(
    @Query() query: QueryEventsDto,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: UserRole,
  ) {
    return this.eventsService.findAll(query, userId, userRole);
  }

  @Get('my-registrations')
  @ApiOperation({ summary: 'List current user event registrations' })
  @ApiResponse({ status: 200, description: 'Returns user registrations' })
  async getMyRegistrations(@CurrentUser('id') userId: string) {
    return this.eventsService.getMyRegistrations(userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get event by ID' })
  @ApiResponse({ status: 200, description: 'Returns event details' })
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: UserRole,
  ) {
    return this.eventsService.findOne(id, userId, userRole);
  }

  @Patch(':id')
  @Roles(UserRole.FACULTY, UserRole.ADMIN, UserRole.DEPARTMENT_OFFICER)
  @ApiOperation({ summary: 'Update an event' })
  @ApiResponse({ status: 200, description: 'Event updated successfully' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateEventDto: UpdateEventDto,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: UserRole,
  ) {
    return this.eventsService.update(id, updateEventDto, userId, userRole);
  }

  @Patch(':id/cancel')
  @Roles(UserRole.FACULTY, UserRole.ADMIN, UserRole.DEPARTMENT_OFFICER)
  @ApiOperation({ summary: 'Cancel an event' })
  @ApiResponse({ status: 200, description: 'Event cancelled successfully' })
  async cancel(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: UserRole,
  ) {
    return this.eventsService.cancel(id, userId, userRole);
  }

  @Delete(':id')
  @Roles(UserRole.FACULTY, UserRole.ADMIN, UserRole.DEPARTMENT_OFFICER)
  @ApiOperation({ summary: 'Delete an event' })
  @ApiResponse({ status: 200, description: 'Event deleted successfully' })
  async remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: UserRole,
  ) {
    return this.eventsService.remove(id, userId, userRole);
  }

  @Post(':id/register')
  @ApiOperation({ summary: 'Register for an event (generates barcode)' })
  @ApiResponse({ status: 201, description: 'Registered successfully' })
  @ApiResponse({ status: 409, description: 'Already registered' })
  async register(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.eventsService.register(id, userId);
  }

  @Delete(':id/register')
  @ApiOperation({ summary: 'Cancel event registration' })
  @ApiResponse({ status: 200, description: 'Registration cancelled' })
  async cancelRegistration(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.eventsService.cancelRegistration(id, userId);
  }

  @Get(':id/registrations')
  @ApiOperation({ summary: 'List event registrations (organizer/admin)' })
  @ApiResponse({ status: 200, description: 'Returns registrations' })
  async getRegistrations(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: UserRole,
  ) {
    return this.eventsService.getRegistrations(id, userId, userRole);
  }

  @Get(':id/registrations/:regId/ticket')
  @ApiOperation({ summary: 'Get registration ticket + barcode (owner/admin)' })
  @ApiResponse({ status: 200, description: 'Returns ticket with barcode' })
  async getTicket(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('regId', ParseUUIDPipe) regId: string,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: UserRole,
  ) {
    return this.eventsService.getTicket(id, regId, userId, userRole);
  }
}
