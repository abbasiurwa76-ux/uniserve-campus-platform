import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import PDFDocument from 'pdfkit';
import { PastPaper } from '../database/entities/past-paper.entity';
import { PastPaperComment } from '../database/entities/past-paper-comment.entity';
import { UserRole, ModerationStatus } from '../common/enums';
import { CreatePaperCommentDto, CreatePastPaperDto, QueryPastPapersDto } from './dto';
import { AiService } from '../ai/ai.service';

const MIME_EXTENSIONS: Record<string, string> = {
  'application/pdf': 'pdf',
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/gif': 'gif',
  'image/webp': 'webp',
};

@Injectable()
export class PastPapersService {
  constructor(
    @InjectRepository(PastPaper)
    private readonly pastPaperRepository: Repository<PastPaper>,
    @InjectRepository(PastPaperComment)
    private readonly commentRepository: Repository<PastPaperComment>,
    private readonly aiService: AiService,
  ) {}

  async create(dto: CreatePastPaperDto, userId: string, userRole: UserRole) {
    let moderationStatus = ModerationStatus.PENDING;
    let aiSpamScore: number | null = null;
    let aiReviewNote: string | null = null;
    let reviewedById: string | null = null;
    let reviewedAt: Date | null = null;

    if (userRole === UserRole.ADMIN) {
      moderationStatus = ModerationStatus.APPROVED;
      reviewedById = userId;
      reviewedAt = new Date();
      aiReviewNote = 'Auto-approved (admin upload)';
    } else {
      // AI decides: clean submissions go live now, suspicious ones wait in Spam.
      const ai = await this.aiService.autoModerate(dto.title, dto.description || '');
      aiSpamScore = ai.aiSpamScore;
      aiReviewNote = ai.aiReviewNote;
      moderationStatus = ai.moderationStatus;
      reviewedAt = ai.reviewedAt;
    }

    const paper = this.pastPaperRepository.create({
      ...dto,
      fileUrl: dto.fileUrl ?? null,
      uploadedById: userId,
      moderationStatus,
      aiSpamScore,
      aiReviewNote,
      reviewedById,
      reviewedAt,
    });
    await this.pastPaperRepository.save(paper);
    return this.findOne(paper.id, userId, userRole);
  }

  async findAll(query: QueryPastPapersDto, userId?: string, userRole?: UserRole) {
    const {
      page = 1,
      limit = 10,
      courseCode,
      semester,
      year,
      search,
      sortBy = 'createdAt',
      sortOrder = 'DESC',
    } = query;

    const qb = this.pastPaperRepository
      .createQueryBuilder('paper')
      .leftJoinAndSelect('paper.uploadedBy', 'uploadedBy')
      .leftJoinAndSelect('paper.department', 'department');

    // Public portal: only APPROVED. Admin sees all; uploaders see own non-approved too.
    if (userRole === UserRole.ADMIN) {
      // no moderation filter
    } else if (userId) {
      qb.andWhere('(paper.moderationStatus = :approved OR paper.uploadedById = :userId)', {
        approved: ModerationStatus.APPROVED,
        userId,
      });
    } else {
      qb.andWhere('paper.moderationStatus = :approved', {
        approved: ModerationStatus.APPROVED,
      });
    }

    if (courseCode) {
      qb.andWhere('LOWER(paper.courseCode) = LOWER(:courseCode)', {
        courseCode,
      });
    }

    if (semester) {
      qb.andWhere('LOWER(paper.semester) = LOWER(:semester)', { semester });
    }

    if (year) {
      qb.andWhere('paper.year = :year', { year });
    }

    if (search) {
      qb.andWhere(
        '(paper.title ILIKE :search OR paper.courseName ILIKE :search OR paper.courseCode ILIKE :search OR paper.description ILIKE :search)',
        { search: `%${search}%` },
      );
    }

    const allowedSort = ['createdAt', 'year', 'title', 'courseCode', 'semester'];
    const sortField = allowedSort.includes(sortBy) ? sortBy : 'createdAt';
    qb.orderBy(`paper.${sortField}`, sortOrder === 'ASC' ? 'ASC' : 'DESC');

    const [data, total] = await qb
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  async findOne(id: string, userId?: string, userRole?: UserRole) {
    const paper = await this.pastPaperRepository.findOne({
      where: { id },
      relations: { uploadedBy: true, department: true },
    });

    if (!paper) {
      throw new NotFoundException('Past paper not found');
    }

    this.assertCanView(paper, userId, userRole);
    return paper;
  }

  /**
   * Returns the uploaded file itself (image or PDF). Papers saved as an external
   * link, or without a file, fall back to a generated summary PDF.
   */
  async downloadFile(
    id: string,
    userId: string,
    userRole: UserRole,
  ): Promise<{ buffer: Buffer; filename: string; mime: string }> {
    const paper = await this.pastPaperRepository.findOne({
      where: { id },
      relations: { uploadedBy: true, department: true },
    });
    if (!paper) throw new NotFoundException('Past paper not found');
    this.assertCanView(paper, userId, userRole);

    const safeName =
      `${paper.courseCode}-${paper.title}`.replace(/[^a-z0-9-_]+/gi, '_').slice(0, 80) ||
      'past-paper';

    const match = paper.fileUrl?.match(/^data:([a-z]+\/[a-z0-9.+-]+);base64,(.+)$/i);
    if (match) {
      const mime = match[1].toLowerCase();
      const ext = MIME_EXTENSIONS[mime];
      if (ext) {
        return { buffer: Buffer.from(match[2], 'base64'), filename: `${safeName}.${ext}`, mime };
      }
    }

    const buffer = await this.generatePdf(paper);
    return { buffer, filename: `${safeName}.pdf`, mime: 'application/pdf' };
  }

  // ---------------------------------------------------------------- comments

  async listComments(paperId: string, userId: string, userRole: UserRole) {
    await this.findOne(paperId, userId, userRole);
    const comments = await this.commentRepository.find({
      where: { paperId },
      relations: { user: true },
      order: { createdAt: 'ASC' },
    });
    return comments.map((c) => this.presentComment(c, userId, userRole));
  }

  async addComment(
    paperId: string,
    dto: CreatePaperCommentDto,
    userId: string,
    userRole: UserRole,
  ) {
    const paper = await this.findOne(paperId, userId, userRole);
    if (paper.moderationStatus !== ModerationStatus.APPROVED) {
      throw new ForbiddenException('Comments open once the paper is approved');
    }
    const saved = await this.commentRepository.save(
      this.commentRepository.create({
        paperId,
        userId,
        content: dto.content,
        questionRef: dto.questionRef || null,
      }),
    );
    const full = await this.commentRepository.findOneOrFail({
      where: { id: saved.id },
      relations: { user: true },
    });
    return this.presentComment(full, userId, userRole);
  }

  async removeComment(paperId: string, commentId: string, userId: string, userRole: UserRole) {
    const comment = await this.commentRepository.findOne({ where: { id: commentId, paperId } });
    if (!comment) throw new NotFoundException('Comment not found');
    if (comment.userId !== userId && userRole !== UserRole.ADMIN) {
      throw new ForbiddenException('You can only delete your own comments');
    }
    await this.commentRepository.remove(comment);
    return { message: 'Comment deleted' };
  }

  /** Commenters are shown by name and role only; never their email. */
  private presentComment(c: PastPaperComment, userId: string, userRole: UserRole) {
    return {
      id: c.id,
      content: c.content,
      questionRef: c.questionRef,
      createdAt: c.createdAt,
      author: { id: c.user?.id, name: c.user?.name ?? 'User', role: c.user?.role },
      canDelete: c.userId === userId || userRole === UserRole.ADMIN,
    };
  }

  async remove(id: string, userId: string, userRole: UserRole) {
    const paper = await this.pastPaperRepository.findOne({ where: { id } });
    if (!paper) {
      throw new NotFoundException('Past paper not found');
    }

    if (paper.uploadedById !== userId && userRole !== UserRole.ADMIN) {
      throw new ForbiddenException('Only the uploader or an admin can delete this past paper');
    }

    await this.pastPaperRepository.remove(paper);
    return { message: 'Past paper deleted successfully' };
  }

  private assertCanView(paper: PastPaper, userId?: string, userRole?: UserRole) {
    if (paper.moderationStatus === ModerationStatus.APPROVED) return;
    if (userRole === UserRole.ADMIN) return;
    if (userId && paper.uploadedById === userId) return;
    throw new ForbiddenException('Past paper is not publicly available yet');
  }

  private generatePdf(paper: PastPaper): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ margin: 50 });
      const chunks: Buffer[] = [];

      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      doc.fontSize(20).text('UniServe Past Paper', { align: 'center' });
      doc.moveDown();
      doc.fontSize(16).text(paper.title);
      doc.moveDown(0.5);
      doc.fontSize(12);
      doc.text(`Course: ${paper.courseCode} — ${paper.courseName}`);
      doc.text(`Semester: ${paper.semester}`);
      doc.text(`Year: ${paper.year}`);
      if (paper.department) {
        doc.text(`Department: ${paper.department.name}`);
      }
      if (paper.fileUrl) {
        if (paper.fileUrl.startsWith('data:')) {
          const mime = paper.fileUrl.slice(5, paper.fileUrl.indexOf(';') || 5);
          doc.text(`Attached file: embedded ${mime || 'media'} (data URL)`);
        } else {
          doc.text(`File URL: ${paper.fileUrl}`);
        }
      }
      doc.moveDown();
      doc.text('Description:');
      doc.text(paper.description || 'No description provided.');
      doc.moveDown(2);
      doc
        .fontSize(10)
        .fillColor('#666')
        .text('Generated by UniServe Campus Platform', { align: 'center' });

      doc.end();
    });
  }
}
