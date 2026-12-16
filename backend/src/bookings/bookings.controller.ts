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
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { BookingsService } from './bookings.service';
import {
  CreateBookingDto,
  CreateRecurringBookingDto,
  RescheduleBookingDto,
  ApproveBookingDto,
  RejectBookingDto,
  QueryBookingsDto,
} from './dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles, MembersOnly } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserRole } from '../common/enums';

@ApiTags('Bookings')
@Controller('bookings')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Post()
  @MembersOnly()
  @ApiOperation({ summary: 'Create a new booking' })
  @ApiResponse({ status: 201, description: 'Booking created successfully' })
  @ApiResponse({ status: 409, description: 'Facility already booked at this time' })
  async create(@Body() createBookingDto: CreateBookingDto, @CurrentUser('id') userId: string) {
    return this.bookingsService.create(createBookingDto, userId);
  }

  @Post('recurring')
  @MembersOnly()
  @ApiOperation({ summary: 'Create recurring weekly bookings' })
  @ApiResponse({
    status: 201,
    description: 'Recurring bookings created successfully',
  })
  @ApiResponse({
    status: 409,
    description: 'Conflict detected in one of the weeks',
  })
  async createRecurring(
    @Body() createRecurringDto: CreateRecurringBookingDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.bookingsService.createRecurring(createRecurringDto, userId);
  }

  @Get()
  @ApiOperation({ summary: 'Get all bookings (filtered by role)' })
  @ApiResponse({ status: 200, description: 'Returns paginated bookings' })
  async findAll(
    @Query() query: QueryBookingsDto,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: UserRole,
  ) {
    return this.bookingsService.findAll(query, userId, userRole);
  }

  @Get('calendar')
  @ApiOperation({ summary: 'Get bookings in calendar format' })
  @ApiResponse({
    status: 200,
    description: 'Returns bookings formatted for FullCalendar',
  })
  async getCalendar(
    @Query('facilityId', ParseUUIDPipe) facilityId: string,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: UserRole,
  ) {
    return this.bookingsService.getCalendar(facilityId, startDate, endDate, userId, userRole);
  }

  @Get('day-slots')
  @ApiOperation({ summary: 'Busy time ranges for a facility on one day (no personal data)' })
  async daySlots(
    @Query('facilityId', ParseUUIDPipe) facilityId: string,
    @Query('date') date: string,
  ) {
    return this.bookingsService.getDaySlots(facilityId, date);
  }

  @Get('availability')
  @ApiOperation({ summary: 'Check facility availability' })
  @ApiResponse({
    status: 200,
    description: 'Returns availability status and conflicts',
  })
  async checkAvailability(
    @Query('facilityId', ParseUUIDPipe) facilityId: string,
    @Query('startTime') startTime: string,
    @Query('endTime') endTime: string,
  ) {
    return this.bookingsService.checkAvailability(facilityId, startTime, endTime);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get booking by ID' })
  @ApiResponse({ status: 200, description: 'Returns booking details' })
  @ApiResponse({ status: 404, description: 'Booking not found' })
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: UserRole,
  ) {
    return this.bookingsService.findOne(id, userId, userRole);
  }

  @Patch(':id/approve')
  @Roles(UserRole.ADMIN, UserRole.DEPARTMENT_OFFICER)
  @ApiOperation({ summary: 'Approve a booking' })
  @ApiResponse({ status: 200, description: 'Booking approved successfully' })
  async approve(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() approveDto: ApproveBookingDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.bookingsService.approve(id, approveDto, userId);
  }

  @Patch(':id/reject')
  @Roles(UserRole.ADMIN, UserRole.DEPARTMENT_OFFICER)
  @ApiOperation({ summary: 'Reject a booking' })
  @ApiResponse({ status: 200, description: 'Booking rejected successfully' })
  async reject(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() rejectDto: RejectBookingDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.bookingsService.reject(id, rejectDto, userId);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Cancel a booking' })
  @ApiResponse({ status: 200, description: 'Booking cancelled successfully' })
  async cancel(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: UserRole,
  ) {
    return this.bookingsService.cancel(id, userId, userRole);
  }

  @Patch(':id/reschedule')
  @ApiOperation({ summary: 'Reschedule a booking' })
  @ApiResponse({ status: 200, description: 'Booking rescheduled successfully' })
  @ApiResponse({ status: 409, description: 'New time slot already booked' })
  async reschedule(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() rescheduleDto: RescheduleBookingDto,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: UserRole,
  ) {
    return this.bookingsService.reschedule(id, rescheduleDto, userId, userRole);
  }
}
