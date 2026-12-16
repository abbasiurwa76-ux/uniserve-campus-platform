import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { LostFoundService } from './lost-found.service';
import { ClaimLostFoundDto, CreateLostFoundDto, QueryLostFoundDto, ResolveClaimDto } from './dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { AuthUser } from '../common/types/auth-user';
import { MembersOnly } from '../common/decorators/roles.decorator';

@ApiTags('Lost & Found')
@ApiBearerAuth()
@Controller('lost-found')
export class LostFoundController {
  constructor(private readonly lostFoundService: LostFoundService) {}

  @Post()
  @MembersOnly()
  @ApiOperation({ summary: 'Report a lost or found item' })
  @ApiResponse({ status: 201, description: 'Item listed' })
  create(@Body() dto: CreateLostFoundDto, @CurrentUser() user: AuthUser) {
    return this.lostFoundService.create(dto, user);
  }

  @Get()
  @ApiOperation({ summary: 'Browse / search items (defaults to unresolved items)' })
  findAll(@Query() query: QueryLostFoundDto, @CurrentUser() user: AuthUser) {
    return this.lostFoundService.findAll(query, user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Item details' })
  @ApiResponse({ status: 404, description: 'Item not found' })
  findOne(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser) {
    return this.lostFoundService.findOne(id, user);
  }

  @Post(':id/claim')
  @MembersOnly()
  @ApiOperation({ summary: 'Claim an item with proof of ownership' })
  claim(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ClaimLostFoundDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.lostFoundService.claim(id, dto, user);
  }

  @Patch(':id/claim')
  @ApiOperation({ summary: 'Approve or reject the pending claim (reporter / Security)' })
  resolveClaim(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ResolveClaimDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.lostFoundService.resolveClaim(id, dto, user);
  }

  @Patch(':id/close')
  @ApiOperation({ summary: 'Close the listing (reporter / Security)' })
  close(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser) {
    return this.lostFoundService.close(id, user);
  }
}
