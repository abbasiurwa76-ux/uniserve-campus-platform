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
  Res,
  StreamableFile,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import type { Response } from 'express';
import { PastPapersService } from './past-papers.service';
import { CreatePaperCommentDto, CreatePastPaperDto, QueryPastPapersDto } from './dto';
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
  @Roles(UserRole.STUDENT, UserRole.FACULTY, UserRole.DEPARTMENT_OFFICER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Upload a past paper (moderated for non-admin)' })
  @ApiResponse({ status: 201, description: 'Past paper created successfully' })
  async create(
    @Body() createPastPaperDto: CreatePastPaperDto,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: UserRole,
  ) {
    return this.pastPapersService.create(createPastPaperDto, userId, userRole);
  }

  @Get()
  @ApiOperation({ summary: 'List past papers with filters (APPROVED only publicly)' })
  @ApiResponse({ status: 200, description: 'Returns paginated past papers' })
  async findAll(
    @Query() query: QueryPastPapersDto,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: UserRole,
  ) {
    return this.pastPapersService.findAll(query, userId, userRole);
  }

  @Get(':id/download')
  @ApiOperation({ summary: 'Download the uploaded paper file (image or PDF)' })
  @ApiResponse({ status: 200, description: 'File stream' })
  async download(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: UserRole,
    @Query('inline') inline: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { buffer, filename, mime } = await this.pastPapersService.downloadFile(
      id,
      userId,
      userRole,
    );
    res.set({
      'Content-Type': mime,
      'Content-Disposition': `${inline === 'true' ? 'inline' : 'attachment'}; filename="${filename}"`,
      'X-Content-Type-Options': 'nosniff',
    });
    return new StreamableFile(buffer);
  }

  @Get(':id/comments')
  @ApiOperation({ summary: 'Questions and comments on a past paper' })
  async listComments(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: UserRole,
  ) {
    return this.pastPapersService.listComments(id, userId, userRole);
  }

  @Post(':id/comments')
  @ApiOperation({ summary: 'Ask a question or leave a comment on a past paper' })
  async addComment(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreatePaperCommentDto,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: UserRole,
  ) {
    return this.pastPapersService.addComment(id, dto, userId, userRole);
  }

  @Delete(':id/comments/:commentId')
  @ApiOperation({ summary: 'Delete a comment (author or admin)' })
  async removeComment(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('commentId', ParseUUIDPipe) commentId: string,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: UserRole,
  ) {
    return this.pastPapersService.removeComment(id, commentId, userId, userRole);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get past paper by ID' })
  @ApiResponse({ status: 200, description: 'Returns past paper details' })
  @ApiResponse({ status: 404, description: 'Past paper not found' })
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: UserRole,
  ) {
    return this.pastPapersService.findOne(id, userId, userRole);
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
