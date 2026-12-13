import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import PDFDocument from 'pdfkit';
import { PastPaper } from '../database/entities/past-paper.entity';
import { UserRole, ModerationStatus } from '../common/enums';
import { CreatePastPaperDto, QueryPastPapersDto } from './dto';
import { AiService } from '../ai/ai.service';

@Injectable()
export class PastPapersService {
  constructor(
    @InjectRepository(PastPaper)
    private readonly pastPaperRepository: Repository<PastPaper>,
    private readonly aiService: AiService,
  ) {}

  async create(
    dto: CreatePastPaperDto,
    userId: string,
    userRole: UserRole,
  ) {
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
      const review = await this.aiService.reviewContent(
        dto.title,
        dto.description || '',
      );
      aiSpamScore = review.score;
      aiReviewNote = review.note;
      moderationStatus =
        review.decision === 'SPAM'
          ? ModerationStatus.SPAM
          : ModerationStatus.AI_APPROVED;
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
      qb.andWhere(
        '(paper.moderationStatus = :approved OR paper.uploadedById = :userId)',
        { approved: ModerationStatus.APPROVED, userId },
      );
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

  async downloadPdf(
    id: string,
    userId: string,
    userRole: UserRole,
  ): Promise<{ buffer: Buffer; filename: string; fileUrl?: string | null }> {
    const paper = await this.pastPaperRepository.findOne({
      where: { id },
      relations: { uploadedBy: true, department: true },
    });

    if (!paper) {
      throw new NotFoundException('Past paper not found');
    }

    const canAccess =
      paper.moderationStatus === ModerationStatus.APPROVED ||
      paper.uploadedById === userId ||
      userRole === UserRole.ADMIN;

    if (!canAccess) {
      throw new ForbiddenException(
        'Download available only for approved papers (or uploader/admin)',
      );
    }

    const buffer = await this.generatePdf(paper);
    const safeName = paper.title.replace(/[^a-z0-9-_]+/gi, '_').slice(0, 60);
    return {
      buffer,
      filename: `${safeName || 'past-paper'}.pdf`,
      fileUrl: paper.fileUrl,
    };
  }

  async remove(id: string, userId: string, userRole: UserRole) {
    const paper = await this.pastPaperRepository.findOne({ where: { id } });
    if (!paper) {
      throw new NotFoundException('Past paper not found');
    }

    if (paper.uploadedById !== userId && userRole !== UserRole.ADMIN) {
      throw new ForbiddenException(
        'Only the uploader or an admin can delete this past paper',
      );
    }

    await this.pastPaperRepository.remove(paper);
    return { message: 'Past paper deleted successfully' };
  }

  private assertCanView(
    paper: PastPaper,
    userId?: string,
    userRole?: UserRole,
  ) {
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
