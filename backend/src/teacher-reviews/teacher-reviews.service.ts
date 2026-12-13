import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TeacherReview } from '../database/entities/teacher-review.entity';
import { UserRole } from '../common/enums';
import { CreateTeacherReviewDto, QueryTeacherReviewsDto } from './dto';

@Injectable()
export class TeacherReviewsService {
  constructor(
    @InjectRepository(TeacherReview)
    private readonly reviewRepository: Repository<TeacherReview>,
  ) {}

  async create(dto: CreateTeacherReviewDto, studentId: string) {
    const review = this.reviewRepository.create({
      ...dto,
      studentId,
      isAnonymous: dto.isAnonymous ?? true,
    });
    await this.reviewRepository.save(review);
    return this.findOne(review.id);
  }

  async findAll(query: QueryTeacherReviewsDto) {
    const {
      page = 1,
      limit = 10,
      teacherName,
      department,
      courseCode,
      sortBy = 'createdAt',
      sortOrder = 'DESC',
    } = query;

    const qb = this.reviewRepository.createQueryBuilder('review');

    if (teacherName) {
      qb.andWhere('LOWER(review.teacherName) LIKE LOWER(:teacherName)', {
        teacherName: `%${teacherName}%`,
      });
    }

    if (department) {
      qb.andWhere('LOWER(review.department) LIKE LOWER(:department)', {
        department: `%${department}%`,
      });
    }

    if (courseCode) {
      qb.andWhere('LOWER(review.courseCode) = LOWER(:courseCode)', {
        courseCode,
      });
    }

    const allowedSort = ['createdAt', 'rating', 'teacherName'];
    const sortField = allowedSort.includes(sortBy) ? sortBy : 'createdAt';
    qb.orderBy(`review.${sortField}`, sortOrder === 'ASC' ? 'ASC' : 'DESC');

    const [reviews, total] = await qb
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    const data = reviews.map((review) => this.sanitizeReview(review));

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

  async getSummary() {
    const rows = await this.reviewRepository
      .createQueryBuilder('review')
      .select('review.teacherName', 'teacherName')
      .addSelect('review.department', 'department')
      .addSelect('AVG(review.rating)', 'averageRating')
      .addSelect('COUNT(review.id)', 'reviewCount')
      .groupBy('review.teacherName')
      .addGroupBy('review.department')
      .orderBy('"averageRating"', 'DESC')
      .getRawMany();

    return rows.map((row) => ({
      teacherName: row.teacherName,
      department: row.department,
      averageRating: Number(parseFloat(row.averageRating).toFixed(2)),
      reviewCount: Number(row.reviewCount),
    }));
  }

  async findOne(id: string) {
    const review = await this.reviewRepository.findOne({ where: { id } });
    if (!review) {
      throw new NotFoundException('Teacher review not found');
    }
    return this.sanitizeReview(review);
  }

  async remove(id: string, userId: string, userRole: UserRole) {
    const review = await this.reviewRepository.findOne({ where: { id } });
    if (!review) {
      throw new NotFoundException('Teacher review not found');
    }

    if (review.studentId !== userId && userRole !== UserRole.ADMIN) {
      throw new ForbiddenException(
        'Only the author or an admin can delete this review',
      );
    }

    await this.reviewRepository.remove(review);
    return { message: 'Teacher review deleted successfully' };
  }

  private sanitizeReview(review: TeacherReview) {
    if (review.isAnonymous) {
      const { studentId, ...rest } = review;
      return { ...rest, studentId: undefined };
    }
    return review;
  }
}
