import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  Query,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { AnnouncementsService } from './announcements.service';
import { CreateAnnouncementDto, QueryAnnouncementsDto } from './dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserRole } from '../common/enums';
import { AuthUser } from '../common/types/auth-user';

@ApiTags('Announcements')
@Controller('announcements')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class AnnouncementsController {
  constructor(private readonly announcementsService: AnnouncementsService) {}

  @Post()
  @Roles(UserRole.ADMIN, UserRole.DEPARTMENT_OFFICER)
  @ApiOperation({ summary: 'Create an announcement (admin: anyone; officer: own department)' })
  @ApiResponse({ status: 201, description: 'Announcement created and audience notified' })
  async create(@Body() createDto: CreateAnnouncementDto, @CurrentUser() user: AuthUser) {
    return this.announcementsService.create(createDto, user);
  }

  @Get()
  @ApiOperation({ summary: 'List announcements (filtered by role/dept)' })
  @ApiResponse({ status: 200, description: 'Returns paginated announcements' })
  async findAll(
    @Query() query: QueryAnnouncementsDto,
    @CurrentUser('role') userRole: UserRole,
    @CurrentUser('departmentId') departmentId: string,
  ) {
    return this.announcementsService.findAll(query, userRole, departmentId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get announcement by ID' })
  @ApiResponse({ status: 200, description: 'Returns announcement details' })
  async findOne(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser) {
    return this.announcementsService.findOne(id, user);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN, UserRole.DEPARTMENT_OFFICER)
  @ApiOperation({ summary: 'Delete an announcement (admin, or the officer who posted it)' })
  @ApiResponse({ status: 200, description: 'Announcement deleted successfully' })
  async remove(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser) {
    return this.announcementsService.remove(id, user);
  }
}
