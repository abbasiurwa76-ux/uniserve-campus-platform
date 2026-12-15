import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Department } from '../database/entities/department.entity';
import { User } from '../database/entities/user.entity';
import { Complaint } from '../database/entities/complaint.entity';
import { ComplaintStatus, UserRole } from '../common/enums';
import { CreateDepartmentDto, UpdateDepartmentDto } from './dto';

const OPEN_STATUSES = [
  ComplaintStatus.SUBMITTED,
  ComplaintStatus.ASSIGNED,
  ComplaintStatus.IN_PROGRESS,
  ComplaintStatus.REOPENED,
];

@Injectable()
export class DepartmentsService {
  constructor(
    @InjectRepository(Department)
    private readonly departmentRepository: Repository<Department>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Complaint)
    private readonly complaintRepository: Repository<Complaint>,
  ) {}

  /** Active departments for everyone; admins can include inactive ones and counts. */
  async findAll(includeInactive = false, withStats = false) {
    const departments = await this.departmentRepository.find({
      where: includeInactive ? {} : { isActive: true },
      order: { name: 'ASC' },
    });
    if (!withStats) return departments;

    const officerCounts = await this.userRepository
      .createQueryBuilder('u')
      .select('u.departmentId', 'departmentId')
      .addSelect('COUNT(*)::int', 'count')
      .where('u.role = :role', { role: UserRole.DEPARTMENT_OFFICER })
      .andWhere('u.isActive = true')
      .groupBy('u.departmentId')
      .getRawMany<{ departmentId: string; count: number }>();

    const openComplaints = await this.complaintRepository
      .createQueryBuilder('c')
      .select('c.departmentId', 'departmentId')
      .addSelect('COUNT(*)::int', 'count')
      .where('c.status IN (:...open)', { open: OPEN_STATUSES })
      .groupBy('c.departmentId')
      .getRawMany<{ departmentId: string; count: number }>();

    const officersBy = new Map(officerCounts.map((r) => [r.departmentId, r.count]));
    const openBy = new Map(openComplaints.map((r) => [r.departmentId, r.count]));

    return departments.map((d) => ({
      ...d,
      officerCount: officersBy.get(d.id) ?? 0,
      openComplaints: openBy.get(d.id) ?? 0,
    }));
  }

  async findOne(id: string) {
    const department = await this.departmentRepository.findOne({ where: { id } });
    if (!department) throw new NotFoundException('Department not found');
    return department;
  }

  async create(dto: CreateDepartmentDto) {
    await this.assertUnique(dto.name, dto.code);
    const department = this.departmentRepository.create({ ...dto, code: dto.code ?? null });
    return this.departmentRepository.save(department);
  }

  async update(id: string, dto: UpdateDepartmentDto) {
    const department = await this.findOne(id);
    await this.assertUnique(
      dto.name && dto.name !== department.name ? dto.name : undefined,
      dto.code && dto.code !== department.code ? dto.code : undefined,
    );
    Object.assign(department, dto);
    return this.departmentRepository.save(department);
  }

  private async assertUnique(name?: string, code?: string) {
    if (name) {
      const exists = await this.departmentRepository
        .createQueryBuilder('d')
        .where('LOWER(d.name) = LOWER(:name)', { name })
        .getExists();
      if (exists) throw new ConflictException('A department with this name already exists');
    }
    if (code) {
      const exists = await this.departmentRepository.exists({ where: { code } });
      if (exists) throw new ConflictException('A department with this code already exists');
    }
  }
}
