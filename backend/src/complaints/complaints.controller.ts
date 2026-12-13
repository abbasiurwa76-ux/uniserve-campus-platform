import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Query,
  UseGuards,
  UseInterceptors,
  UploadedFiles,
  ParseUUIDPipe,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiConsumes,
} from '@nestjs/swagger';
import { ComplaintsService } from './complaints.service';
import {
  CreateComplaintDto,
  UpdateComplaintStatusDto,
  CreateCommentDto,
  AssignComplaintDto,
  SubmitFeedbackDto,
  QueryComplaintsDto,
  ReopenComplaintDto,
} from './dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserRole } from '../common/enums';
import { diskStorage } from 'multer';
import { extname } from 'path';
import * as fs from 'fs';

// Multer configuration for file uploads
const uploadConfig = {
  storage: diskStorage({
    destination: (req, file, cb) => {
      const uploadPath = './uploads/complaints';
      if (!fs.existsSync(uploadPath)) {
        fs.mkdirSync(uploadPath, { recursive: true });
      }
      cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
      cb(null, `complaint-${uniqueSuffix}${extname(file.originalname)}`);
    },
  }),
  fileFilter: (req: any, file: Express.Multer.File, cb: any) => {
    // Allow only images and PDFs
    const allowedTypes = /jpeg|jpg|png|gif|pdf/;
    const extName = allowedTypes.test(extname(file.originalname).toLowerCase());
    const mimeType = allowedTypes.test(file.mimetype);

    if (extName && mimeType) {
      cb(null, true);
    } else {
      cb(
        new Error('Invalid file type. Only images and PDFs are allowed.'),
        false,
      );
    }
  },
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB
    files: 5, // Max 5 files
  },
};

@ApiTags('Complaints')
@Controller('complaints')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class ComplaintsController {
  constructor(private readonly complaintsService: ComplaintsService) {}

  @Post()
  @ApiOperation({ summary: 'Submit a new complaint' })
  @ApiConsumes('multipart/form-data')
  @ApiResponse({ status: 201, description: 'Complaint created successfully' })
  @UseInterceptors(FilesInterceptor('files', 5, uploadConfig))
  async create(
    @Body() createComplaintDto: CreateComplaintDto,
    @CurrentUser('id') userId: string,
    @UploadedFiles() files?: Express.Multer.File[],
  ) {
    return this.complaintsService.create(createComplaintDto, userId, files);
  }

  @Get()
  @ApiOperation({ summary: 'Get all complaints (filtered by role)' })
  @ApiResponse({ status: 200, description: 'Returns paginated complaints' })
  async findAll(
    @Query() query: QueryComplaintsDto,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: UserRole,
  ) {
    return this.complaintsService.findAll(query, userId, userRole);
  }

  @Get('overdue')
  @Roles(UserRole.ADMIN, UserRole.DEPARTMENT_OFFICER)
  @ApiOperation({ summary: 'Get overdue complaints' })
  @ApiResponse({ status: 200, description: 'Returns overdue complaints' })
  async getOverdue(@Query('departmentId') departmentId?: string) {
    return this.complaintsService.getOverdueComplaints(departmentId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get complaint by ID' })
  @ApiResponse({ status: 200, description: 'Returns complaint details' })
  @ApiResponse({ status: 404, description: 'Complaint not found' })
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: UserRole,
  ) {
    return this.complaintsService.findOne(id, userId, userRole);
  }

  @Patch(':id/status')
  @Roles(UserRole.ADMIN, UserRole.DEPARTMENT_OFFICER)
  @ApiOperation({ summary: 'Update complaint status' })
  @ApiResponse({ status: 200, description: 'Status updated successfully' })
  @ApiResponse({
    status: 422,
    description: 'Invalid status transition',
  })
  async updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateStatusDto: UpdateComplaintStatusDto,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: UserRole,
  ) {
    return this.complaintsService.updateStatus(
      id,
      updateStatusDto,
      userId,
      userRole,
    );
  }

  @Post(':id/assign')
  @Roles(UserRole.ADMIN, UserRole.DEPARTMENT_OFFICER)
  @ApiOperation({ summary: 'Assign complaint to officer' })
  @ApiResponse({ status: 200, description: 'Complaint assigned successfully' })
  async assign(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() assignDto: AssignComplaintDto,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: UserRole,
  ) {
    return this.complaintsService.assign(id, assignDto, userId, userRole);
  }

  @Post(':id/comments')
  @ApiOperation({ summary: 'Add comment to complaint' })
  @ApiResponse({ status: 201, description: 'Comment added successfully' })
  async addComment(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() createCommentDto: CreateCommentDto,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: UserRole,
  ) {
    return this.complaintsService.addComment(
      id,
      createCommentDto,
      userId,
      userRole,
    );
  }

  @Get(':id/comments')
  @ApiOperation({ summary: 'Get all comments for a complaint' })
  @ApiResponse({ status: 200, description: 'Returns comments' })
  async getComments(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: UserRole,
  ) {
    return this.complaintsService.getComments(id, userId, userRole);
  }

  @Post(':id/feedback')
  @Roles(UserRole.STUDENT)
  @ApiOperation({ summary: 'Submit feedback for resolved complaint' })
  @ApiResponse({ status: 200, description: 'Feedback submitted successfully' })
  async submitFeedback(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() feedbackDto: SubmitFeedbackDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.complaintsService.submitFeedback(id, feedbackDto, userId);
  }

  @Post(':id/reopen')
  @Roles(UserRole.STUDENT)
  @ApiOperation({ summary: 'Reopen a resolved or rejected complaint' })
  @ApiResponse({ status: 200, description: 'Complaint reopened successfully' })
  @ApiResponse({
    status: 400,
    description: 'Complaint can only be reopened once',
  })
  async reopen(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() reopenDto: ReopenComplaintDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.complaintsService.reopen(id, reopenDto, userId);
  }

  @Post(':id/attachments')
  @ApiOperation({ summary: 'Upload additional attachments' })
  @ApiConsumes('multipart/form-data')
  @ApiResponse({
    status: 201,
    description: 'Attachments uploaded successfully',
  })
  @UseInterceptors(FilesInterceptor('files', 5, uploadConfig))
  async uploadAttachments(
    @Param('id', ParseUUIDPipe) id: string,
    @UploadedFiles() files: Express.Multer.File[],
    @CurrentUser('id') userId: string,
  ) {
    return this.complaintsService.uploadAttachments(id, files, userId);
  }
}
