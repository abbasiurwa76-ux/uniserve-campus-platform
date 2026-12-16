import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Query,
  Res,
  UseInterceptors,
  UploadedFiles,
  ParseUUIDPipe,
  BadRequestException,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiConsumes } from '@nestjs/swagger';
import { Response } from 'express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { randomUUID } from 'crypto';
import * as fs from 'fs';
import { ComplaintsService, COMPLAINT_UPLOAD_DIR } from './complaints.service';
import {
  CreateComplaintDto,
  UpdateComplaintStatusDto,
  CreateCommentDto,
  AssignComplaintDto,
  RouteComplaintDto,
  SubmitFeedbackDto,
  QueryComplaintsDto,
  ReopenComplaintDto,
} from './dto';
import { Roles, MembersOnly } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserRole } from '../common/enums';
import { AuthUser } from '../common/types/auth-user';

const ALLOWED_UPLOADS: Record<string, string[]> = {
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'image/gif': ['.gif'],
  'image/webp': ['.webp'],
  'application/pdf': ['.pdf'],
};

/**
 * Uploads: random server-side file names (client names never touch the disk),
 * MIME type AND extension must both be on the allow-list, 5 MB / 5 files max.
 */
const uploadConfig = {
  storage: diskStorage({
    destination: (_req, _file, cb) => {
      fs.mkdirSync(COMPLAINT_UPLOAD_DIR, { recursive: true });
      cb(null, COMPLAINT_UPLOAD_DIR);
    },
    filename: (_req, file, cb) => {
      cb(null, `${randomUUID()}${extname(file.originalname).toLowerCase()}`);
    },
  }),
  fileFilter: (
    _req: unknown,
    file: Express.Multer.File,
    cb: (e: Error | null, ok: boolean) => void,
  ) => {
    const ext = extname(file.originalname).toLowerCase();
    if (ALLOWED_UPLOADS[file.mimetype]?.includes(ext)) return cb(null, true);
    cb(
      new BadRequestException(
        'Invalid file type. Only JPG, PNG, GIF, WEBP and PDF files are allowed.',
      ),
      false,
    );
  },
  limits: { fileSize: 5 * 1024 * 1024, files: 5 },
};

const STAFF = [UserRole.ADMIN, UserRole.DEPARTMENT_OFFICER];
const SUBMITTERS = [
  UserRole.STUDENT,
  UserRole.FACULTY,
  UserRole.DEPARTMENT_OFFICER,
  UserRole.ADMIN,
];

@ApiTags('Complaints')
@Controller('complaints')
@ApiBearerAuth()
export class ComplaintsController {
  constructor(private readonly complaintsService: ComplaintsService) {}

  @Post()
  @MembersOnly()
  @ApiOperation({ summary: 'Submit a complaint (AI routes it to a department)' })
  @ApiConsumes('multipart/form-data')
  @ApiResponse({ status: 201, description: 'Complaint created and routed' })
  @ApiResponse({ status: 400, description: 'Validation failed / invalid file' })
  @UseInterceptors(FilesInterceptor('files', 5, uploadConfig))
  create(
    @Body() dto: CreateComplaintDto,
    @CurrentUser() user: AuthUser,
    @UploadedFiles() files?: Express.Multer.File[],
  ) {
    return this.complaintsService.create(dto, user, files);
  }

  @Get()
  @ApiOperation({ summary: 'List complaints visible to the caller (role/department scoped)' })
  findAll(@Query() query: QueryComplaintsDto, @CurrentUser() user: AuthUser) {
    return this.complaintsService.findAll(query, user);
  }

  @Get('overdue')
  @Roles(...STAFF)
  @ApiOperation({ summary: 'Overdue complaints (SLA breached)' })
  getOverdue(@CurrentUser() user: AuthUser, @Query('departmentId') departmentId?: string) {
    if (departmentId && !/^[0-9a-f-]{36}$/i.test(departmentId)) {
      throw new BadRequestException('departmentId must be a UUID');
    }
    return this.complaintsService.getOverdueComplaints(user, departmentId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Complaint details with timeline and comments' })
  @ApiResponse({ status: 404, description: 'Not found or not visible to caller' })
  findOne(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser) {
    return this.complaintsService.findOne(id, user);
  }

  @Patch(':id/status')
  @Roles(...STAFF)
  @ApiOperation({ summary: 'Move complaint through its workflow' })
  @ApiResponse({ status: 422, description: 'Invalid status transition' })
  updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateComplaintStatusDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.complaintsService.updateStatus(id, dto, user);
  }

  @Post(':id/assign')
  @Roles(...STAFF)
  @ApiOperation({ summary: 'Assign to an officer of the department' })
  assign(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AssignComplaintDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.complaintsService.assign(id, dto, user);
  }

  @Patch(':id/route')
  @Roles(...STAFF)
  @ApiOperation({ summary: 'Route / forward complaint to a department' })
  route(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RouteComplaintDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.complaintsService.route(id, dto, user);
  }

  @Post(':id/comments')
  @ApiOperation({ summary: 'Add a comment (staff may add internal notes)' })
  addComment(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateCommentDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.complaintsService.addComment(id, dto, user);
  }

  @Get(':id/comments')
  @ApiOperation({ summary: 'Comments (internal notes hidden from non-staff)' })
  getComments(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser) {
    return this.complaintsService.getComments(id, user);
  }

  @Post(':id/feedback')
  @Roles(...SUBMITTERS)
  @ApiOperation({ summary: 'Confirm resolution with a 1-5 rating (closes complaint)' })
  submitFeedback(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SubmitFeedbackDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.complaintsService.submitFeedback(id, dto, user);
  }

  @Post(':id/reopen')
  @Roles(...SUBMITTERS)
  @ApiOperation({ summary: 'Reopen a resolved or rejected complaint (once)' })
  reopen(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReopenComplaintDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.complaintsService.reopen(id, dto, user);
  }

  @Post(':id/attachments')
  @ApiOperation({ summary: 'Upload additional attachments' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FilesInterceptor('files', 5, uploadConfig))
  uploadAttachments(
    @Param('id', ParseUUIDPipe) id: string,
    @UploadedFiles() files: Express.Multer.File[],
    @CurrentUser() user: AuthUser,
  ) {
    return this.complaintsService.uploadAttachments(id, files, user);
  }

  @Get(':id/attachments/:attachmentId')
  @ApiOperation({ summary: 'Download an attachment (same access rules as the complaint)' })
  async downloadAttachment(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('attachmentId', ParseUUIDPipe) attachmentId: string,
    @CurrentUser() user: AuthUser,
    @Res() res: Response,
  ) {
    const { absolute, attachment } = await this.complaintsService.getAttachmentFile(
      id,
      attachmentId,
      user,
    );
    res.setHeader('Content-Type', attachment.fileType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${encodeURIComponent(attachment.fileName)}"`,
    );
    res.sendFile(absolute);
  }
}
