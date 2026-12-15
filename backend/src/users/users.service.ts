import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from '../database/entities/user.entity';
import { Department } from '../database/entities/department.entity';
import { UserRole } from '../common/enums';
import { AuthUser } from '../common/types/auth-user';
import { AuthService, BCRYPT_ROUNDS } from '../auth/auth.service';
import { NotificationsService } from '../notifications/notifications.service';
import {
  ChangePasswordDto,
  CreateUserDto,
  QueryUsersDto,
  QueryStaffDto,
  UpdateProfileDto,
  UpdateUserDto,
} from './dto';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Department)
    private readonly departmentRepository: Repository<Department>,
    private readonly authService: AuthService,
    private readonly notifications: NotificationsService,
  ) {}

  // ------------------------------------------------------------ admin CRUD

  async findAll(query: QueryUsersDto) {
    const { page = 1, limit = 10, search, role, departmentId, isActive } = query;

    const qb = this.userRepository
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.department', 'department')
      .orderBy('user.createdAt', 'DESC');

    if (search) {
      qb.andWhere(
        new Brackets((w) =>
          w
            .where('user.name ILIKE :search')
            .orWhere('user.email ILIKE :search')
            .orWhere('user.registrationId ILIKE :search'),
        ),
        { search: `%${search.replace(/[%_\\]/g, '\\$&')}%` },
      );
    }
    if (role) qb.andWhere('user.role = :role', { role });
    if (departmentId) qb.andWhere('user.departmentId = :departmentId', { departmentId });
    if (isActive !== undefined) qb.andWhere('user.isActive = :isActive', { isActive });

    const [data, total] = await qb
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    const roleCounts = await this.userRepository
      .createQueryBuilder('user')
      .select('user.role', 'role')
      .addSelect('COUNT(*)::int', 'count')
      .groupBy('user.role')
      .getRawMany<{ role: UserRole; count: number }>();

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
        roleCounts: Object.fromEntries(roleCounts.map((r) => [r.role, r.count])),
      },
    };
  }

  async findOne(id: string) {
    const user = await this.userRepository.findOne({
      where: { id },
      relations: { department: true },
    });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async create(dto: CreateUserDto) {
    await this.assertUnique(dto.email, dto.registrationId);
    const departmentId = await this.resolveDepartment(dto.role, dto.departmentId);

    const user = this.userRepository.create({
      name: dto.name,
      email: dto.email,
      registrationId: dto.registrationId,
      role: dto.role,
      departmentId,
      password: await bcrypt.hash(dto.password, BCRYPT_ROUNDS),
    });
    await this.userRepository.save(user);

    await this.notifications.notifyUser(user.id, {
      title: 'Welcome to UniServe',
      message: `An administrator created your ${dto.role.replace('_', ' ').toLowerCase()} account.`,
      type: 'INFO',
    });

    return this.findOne(user.id);
  }

  async update(id: string, dto: UpdateUserDto, actor: AuthUser) {
    const user = await this.findOne(id);

    // An admin must not lock themselves out (last line of defence for admin access).
    if (id === actor.id) {
      if (dto.isActive === false) {
        throw new ForbiddenException('You cannot deactivate your own account');
      }
      if (dto.role && dto.role !== UserRole.ADMIN) {
        throw new ForbiddenException('You cannot remove your own admin role');
      }
    }

    if (dto.registrationId && dto.registrationId !== user.registrationId) {
      await this.assertUnique(undefined, dto.registrationId);
    }

    const nextRole = dto.role ?? user.role;
    const requestedDept =
      dto.departmentId === undefined
        ? (user.departmentId ?? undefined)
        : (dto.departmentId ?? undefined);
    const departmentId = await this.resolveDepartment(nextRole, requestedDept);

    const roleChanged = dto.role && dto.role !== user.role;

    Object.assign(user, {
      name: dto.name ?? user.name,
      registrationId: dto.registrationId ?? user.registrationId,
      role: nextRole,
      isActive: dto.isActive ?? user.isActive,
    });
    user.departmentId = departmentId;
    user.department = undefined as unknown as Department;

    await this.userRepository.save(user);

    if (dto.isActive === false) {
      // Kill existing sessions immediately.
      await this.authService.revokeAllSessions(user.id);
    }
    if (roleChanged) {
      await this.notifications.notifyUser(user.id, {
        title: 'Your role was updated',
        message: `Your account role is now ${nextRole.replace('_', ' ')}.`,
        type: 'INFO',
      });
    }

    return this.findOne(id);
  }

  /** Assignable staff list (complaint/maintenance assignment pickers). */
  async findStaff(query: QueryStaffDto, actor: AuthUser) {
    const qb = this.userRepository
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.department', 'department')
      .where('user.role = :role', { role: UserRole.DEPARTMENT_OFFICER })
      .andWhere('user.isActive = true')
      .orderBy('user.name', 'ASC');

    // Officers may only see colleagues in their own department.
    const departmentId =
      actor.role === UserRole.ADMIN ? query.departmentId : (actor.departmentId ?? '__none__');
    if (departmentId) {
      if (departmentId === '__none__') return [];
      qb.andWhere('user.departmentId = :departmentId', { departmentId });
    }

    const staff = await qb.getMany();
    return staff.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      departmentId: u.departmentId,
      department: u.department ? { id: u.department.id, name: u.department.name } : null,
    }));
  }

  // ------------------------------------------------------------ self-service

  async getProfile(userId: string) {
    return this.findOne(userId);
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const patch: Partial<User> = {};
    if (dto.name !== undefined) patch.name = dto.name;
    if (dto.phone !== undefined) patch.phone = dto.phone || null;
    if (dto.program !== undefined) patch.program = dto.program || null;
    if (dto.semester !== undefined) patch.semester = dto.semester ?? null;
    if (dto.bio !== undefined) patch.bio = dto.bio || null;
    if (dto.avatarUrl !== undefined) patch.avatarUrl = dto.avatarUrl || (null as unknown as string);
    if (!Object.keys(patch).length) throw new BadRequestException('Nothing to update');
    await this.userRepository.update({ id: userId }, patch);
    return this.findOne(userId);
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.userRepository
      .createQueryBuilder('user')
      .addSelect('user.password')
      .where('user.id = :id', { id: userId })
      .getOne();
    if (!user) throw new NotFoundException('User not found');

    if (!(await bcrypt.compare(dto.currentPassword, user.password))) {
      throw new UnauthorizedException('Current password is incorrect');
    }
    if (await bcrypt.compare(dto.newPassword, user.password)) {
      throw new BadRequestException('New password must be different from the current password');
    }

    await this.userRepository.update(
      { id: userId },
      { password: await bcrypt.hash(dto.newPassword, BCRYPT_ROUNDS) },
    );
    // Sign out other devices; the caller logs in again with the new password.
    await this.authService.revokeAllSessions(userId);

    return { message: 'Password changed successfully. Please sign in again.' };
  }

  // ------------------------------------------------------------ helpers

  private async assertUnique(email?: string, registrationId?: string) {
    if (email) {
      const exists = await this.userRepository
        .createQueryBuilder('user')
        .where('LOWER(user.email) = :email', { email: email.toLowerCase() })
        .getExists();
      if (exists) throw new ConflictException('Email already registered');
    }
    if (registrationId) {
      const exists = await this.userRepository.exists({ where: { registrationId } });
      if (exists) throw new ConflictException('Registration ID already in use');
    }
  }

  /** Officers must belong to an active department; other roles may optionally have one. */
  private async resolveDepartment(role: UserRole, departmentId?: string | null) {
    if (!departmentId) {
      if (role === UserRole.DEPARTMENT_OFFICER) {
        throw new BadRequestException('A department is required for department officers');
      }
      return null;
    }
    const department = await this.departmentRepository.findOne({ where: { id: departmentId } });
    if (!department || !department.isActive) {
      throw new BadRequestException('Department not found or inactive');
    }
    return department.id;
  }
}
