import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PastPaper } from '../database/entities/past-paper.entity';
import { UserRole } from '../common/enums';
import { CreatePastPaperDto, QueryPastPapersDto } from './dto';

@Injectable()
export class PastPapersService {
  constructor(
    @InjectRepository(PastPaper)
    private readonly pastPaperRepository: Repository<PastPaper>,
  ) {}

  async create(dto: CreatePastPaperDto, userId: string) {
    const paper = this.pastPaperRepository.create({
      ...dto,
      uploadedById: userId,
    });
    await this.pastPaperRepository.save(paper);
    return this.findOne(paper.id);
  }

  async findAll(query: QueryPastPapersDto) {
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

  async findOne(id: string) {
    const paper = await this.pastPaperRepository.findOne({
      where: { id },
      relations: { uploadedBy: true, department: true },
    });

    if (!paper) {
      throw new NotFoundException('Past paper not found');
    }

    return paper;
  }

  async remove(id: string, userId: string, userRole: UserRole) {
    const paper = await this.findOne(id);

    if (
      paper.uploadedById !== userId &&
      userRole !== UserRole.ADMIN
    ) {
      throw new ForbiddenException(
        'Only the uploader or an admin can delete this past paper',
      );
    }

    await this.pastPaperRepository.remove(paper);
    return { message: 'Past paper deleted successfully' };
  }
}
