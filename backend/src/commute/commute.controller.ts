import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthUser } from '../common/types/auth-user';
import { CommuteService } from './commute.service';
import {
  CreateBusRouteDto,
  CreateRidePostDto,
  QueryPendingRidesDto,
  QueryRidePostsDto,
  ReviewRidePostDto,
  UpdateBusRouteDto,
} from './dto';
import { MembersOnly } from '../common/decorators/roles.decorator';

@ApiTags('Commute')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('commute')
export class CommuteController {
  constructor(private readonly commute: CommuteService) {}

  @Get('bus-routes')
  @ApiOperation({ summary: 'University bus routes, stops and timings' })
  listRoutes(@CurrentUser() user: AuthUser) {
    return this.commute.listRoutes(user);
  }

  @Post('bus-routes')
  @ApiOperation({ summary: 'Add a bus route (admin / Transport office)' })
  createRoute(@Body() dto: CreateBusRouteDto, @CurrentUser() user: AuthUser) {
    return this.commute.createRoute(dto, user);
  }

  @Patch('bus-routes/:id')
  @ApiOperation({ summary: 'Update a bus route (admin / Transport office)' })
  updateRoute(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateBusRouteDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.commute.updateRoute(id, dto, user);
  }

  @Get('rides')
  @ApiOperation({ summary: 'Approved ride offers and requests (or my own posts)' })
  listRides(@Query() query: QueryRidePostsDto, @CurrentUser() user: AuthUser) {
    return this.commute.listRides(query, user);
  }

  @Post('rides')
  @MembersOnly()
  @ApiOperation({ summary: 'Offer seats or request a ride (reviewed before publishing)' })
  createRide(@Body() dto: CreateRidePostDto, @CurrentUser() user: AuthUser) {
    return this.commute.createRide(dto, user);
  }

  @Get('rides/pending')
  @ApiOperation({ summary: 'Ride posts awaiting review (admin / Transport office)' })
  pending(@Query() query: QueryPendingRidesDto, @CurrentUser() user: AuthUser) {
    return this.commute.pending(query, user);
  }

  @Patch('rides/:id/review')
  @ApiOperation({ summary: 'Approve or reject a ride post (admin / Transport office)' })
  review(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReviewRidePostDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.commute.review(id, dto, user);
  }

  @Patch('rides/:id/close')
  @ApiOperation({ summary: 'Close my ride post' })
  close(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser) {
    return this.commute.close(id, user);
  }
}
