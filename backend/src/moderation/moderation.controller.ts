import {
  Controller,
  Get,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
  ParseUUIDPipe,
  BadRequestException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam } from '@nestjs/swagger';
import { ModerationService, ModerationContentType, MODERATION_TYPES } from './moderation.service';
import { RejectModerationDto, QueryModerationDto } from './dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserRole } from '../common/enums';

@ApiTags('Moderation')
@Controller('moderation')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
@Roles(UserRole.ADMIN)
export class ModerationController {
  constructor(private readonly moderationService: ModerationService) {}

  @Get('queue')
  @ApiOperation({ summary: 'Get moderation queue (ADMIN)' })
  @ApiResponse({ status: 200, description: 'Unified moderation queue items' })
  async getQueue(@Query() query: QueryModerationDto) {
    return this.moderationService.getQueue(query.status);
  }

  @Get('spam')
  @ApiOperation({ summary: 'Get spam-flagged items (ADMIN)' })
  @ApiResponse({ status: 200, description: 'Spam moderation items' })
  async getSpam() {
    return this.moderationService.getSpam();
  }

  @Get('auto-approved')
  @ApiOperation({ summary: 'What the AI approved on its own in the last 7 days (ADMIN)' })
  async getAutoApproved() {
    return this.moderationService.getAutoApproved();
  }

  @Patch(':type/:id/approve')
  @ApiOperation({ summary: 'Approve moderated content (ADMIN)' })
  @ApiParam({ name: 'type', enum: MODERATION_TYPES })
  @ApiResponse({ status: 200, description: 'Content approved' })
  async approve(
    @Param('type') type: ModerationContentType,
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') adminId: string,
  ) {
    this.assertType(type);
    return this.moderationService.approve(type, id, adminId);
  }

  @Patch(':type/:id/reject')
  @ApiOperation({ summary: 'Reject moderated content (ADMIN)' })
  @ApiParam({ name: 'type', enum: MODERATION_TYPES })
  @ApiResponse({ status: 200, description: 'Content rejected' })
  async reject(
    @Param('type') type: ModerationContentType,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RejectModerationDto,
    @CurrentUser('id') adminId: string,
  ) {
    this.assertType(type);
    return this.moderationService.reject(type, id, adminId, dto);
  }

  private assertType(type: string): asserts type is ModerationContentType {
    if (!MODERATION_TYPES.includes(type as ModerationContentType)) {
      throw new BadRequestException(
        `Invalid type. Expected one of: ${MODERATION_TYPES.join(', ')}`,
      );
    }
  }
}
