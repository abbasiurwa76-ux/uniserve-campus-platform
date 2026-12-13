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
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { TeacherReviewsService } from './teacher-reviews.service';
import { CreateTeacherReviewDto, QueryTeacherReviewsDto } from './dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserRole } from '../common/enums';

@ApiTags('Teacher Reviews')
@Controller('teacher-reviews')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class TeacherReviewsController {
  constructor(
    private readonly teacherReviewsService: TeacherReviewsService,
  ) {}

  @Post()
  @Roles(UserRole.STUDENT)
  @ApiOperation({ summary: 'Submit a teacher review (moderated)' })
  @ApiResponse({ status: 201, description: 'Review created successfully' })
  async create(
    @Body() createDto: CreateTeacherReviewDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.teacherReviewsService.create(createDto, userId);
  }

  @Get()
  @ApiOperation({ summary: 'List teacher reviews (APPROVED only publicly)' })
  @ApiResponse({ status: 200, description: 'Returns paginated reviews' })
  async findAll(
    @Query() query: QueryTeacherReviewsDto,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: UserRole,
  ) {
    return this.teacherReviewsService.findAll(query, userId, userRole);
  }

  @Get('summary')
  @ApiOperation({ summary: 'Get average ratings by teacher (APPROVED only)' })
  @ApiResponse({ status: 200, description: 'Returns rating summaries' })
  async getSummary() {
    return this.teacherReviewsService.getSummary();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get review by ID' })
  @ApiResponse({ status: 200, description: 'Returns review details' })
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: UserRole,
  ) {
    return this.teacherReviewsService.findOne(id, userId, userRole);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete own review (or admin)' })
  @ApiResponse({ status: 200, description: 'Review deleted successfully' })
  async remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: UserRole,
  ) {
    return this.teacherReviewsService.remove(id, userId, userRole);
  }
}
