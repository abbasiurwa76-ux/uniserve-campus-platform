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
import { PastPapersService } from './past-papers.service';
import { CreatePastPaperDto, QueryPastPapersDto } from './dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserRole } from '../common/enums';

@ApiTags('Past Papers')
@Controller('past-papers')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class PastPapersController {
  constructor(private readonly pastPapersService: PastPapersService) {}

  @Post()
  @Roles(UserRole.FACULTY, UserRole.ADMIN)
  @ApiOperation({ summary: 'Upload a past paper' })
  @ApiResponse({ status: 201, description: 'Past paper created successfully' })
  async create(
    @Body() createPastPaperDto: CreatePastPaperDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.pastPapersService.create(createPastPaperDto, userId);
  }

  @Get()
  @ApiOperation({ summary: 'List past papers with filters' })
  @ApiResponse({ status: 200, description: 'Returns paginated past papers' })
  async findAll(@Query() query: QueryPastPapersDto) {
    return this.pastPapersService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get past paper by ID' })
  @ApiResponse({ status: 200, description: 'Returns past paper details' })
  @ApiResponse({ status: 404, description: 'Past paper not found' })
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.pastPapersService.findOne(id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a past paper (owner or admin)' })
  @ApiResponse({ status: 200, description: 'Past paper deleted successfully' })
  async remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: UserRole,
  ) {
    return this.pastPapersService.remove(id, userId, userRole);
  }
}
