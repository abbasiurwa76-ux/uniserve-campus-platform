import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, Repository } from 'typeorm';
import { LostFoundItem } from '../database/entities/lost-found-item.entity';
import { Department } from '../database/entities/department.entity';
import { DepartmentCode, LostFoundStatus, LostFoundType, UserRole } from '../common/enums';
import { AuthUser } from '../common/types/auth-user';
import { NotificationsService } from '../notifications/notifications.service';
import { ClaimLostFoundDto, CreateLostFoundDto, QueryLostFoundDto, ResolveClaimDto } from './dto';

/**
 * Lost & Found workflow
 *   OPEN --claim--> CLAIMED --approve--> RETURNED
 *                     \--reject--> OPEN
 *   OPEN/CLAIMED --close (reporter/security)--> CLOSED
 * Security department officers (and admins) moderate every item.
 */
@Injectable()
export class LostFoundService {
  constructor(
    @InjectRepository(LostFoundItem)
    private readonly itemRepository: Repository<LostFoundItem>,
    @InjectRepository(Department)
    private readonly departmentRepository: Repository<Department>,
    private readonly notifications: NotificationsService,
  ) {}

  async create(dto: CreateLostFoundDto, user: AuthUser) {
    const item = await this.itemRepository.save(
      this.itemRepository.create({ ...dto, imageUrl: dto.imageUrl ?? null, reportedById: user.id }),
    );

    await this.notifications.notifyDepartmentByCode(DepartmentCode.SECURITY, {
      title: `New ${dto.type === LostFoundType.LOST ? 'lost' : 'found'} item reported`,
      message: `"${dto.title}" at ${dto.location}.`,
      type: 'INFO',
      relatedEntityType: 'LostFoundItem',
      relatedEntityId: item.id,
    });

    return this.findOne(item.id, user);
  }

  async findAll(query: QueryLostFoundDto, user: AuthUser) {
    const { page = 1, limit = 12, type, category, status, mine, search } = query;

    const qb = this.itemRepository
      .createQueryBuilder('item')
      .leftJoinAndSelect('item.reportedBy', 'reportedBy')
      .leftJoinAndSelect('item.claimedBy', 'claimedBy')
      .orderBy('item.createdAt', 'DESC');

    if (mine) {
      qb.andWhere('(item.reportedById = :uid OR item.claimedById = :uid)', { uid: user.id });
    } else if (status) {
      qb.andWhere('item.status = :status', { status });
    } else {
      // Default board: everything still being resolved.
      qb.andWhere('item.status IN (:...active)', {
        active: [LostFoundStatus.OPEN, LostFoundStatus.CLAIMED],
      });
    }
    if (mine && status) qb.andWhere('item.status = :status', { status });
    if (type) qb.andWhere('item.type = :type', { type });
    if (category) qb.andWhere('item.category = :category', { category });
    if (search) {
      qb.andWhere(
        new Brackets((w) =>
          w
            .where('item.title ILIKE :search')
            .orWhere('item.description ILIKE :search')
            .orWhere('item.location ILIKE :search'),
        ),
        { search: `%${search.replace(/[%_\\]/g, '\\$&')}%` },
      );
    }

    const [data, total] = await qb
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    const moderator = await this.isModerator(user);
    return {
      data: data.map((item) => this.present(item, user, moderator)),
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) || 1 },
    };
  }

  async findOne(id: string, user: AuthUser) {
    const item = await this.itemRepository.findOne({
      where: { id },
      relations: { reportedBy: true, claimedBy: true, resolvedBy: true },
    });
    if (!item) throw new NotFoundException('Item not found');
    return this.present(item, user, await this.isModerator(user));
  }

  async claim(id: string, dto: ClaimLostFoundDto, user: AuthUser) {
    const item = await this.getItem(id);

    if (item.reportedById === user.id) {
      throw new BadRequestException('You cannot claim an item you reported');
    }
    if (item.status !== LostFoundStatus.OPEN) {
      throw new BadRequestException('This item already has a pending claim or is resolved');
    }

    item.status = LostFoundStatus.CLAIMED;
    item.claimedById = user.id;
    item.claimMessage = dto.message;
    item.claimedAt = new Date();
    await this.itemRepository.save(item);

    const what = item.type === LostFoundType.FOUND ? 'claims to own' : 'says they found';
    const payload = {
      title: 'New claim on your item',
      message: `${user.name} ${what} "${item.title}": ${dto.message.slice(0, 160)}`,
      type: 'ACTION' as const,
      relatedEntityType: 'LostFoundItem',
      relatedEntityId: id,
    };
    await this.notifications.notifyUser(item.reportedById, payload);
    await this.notifications.notifyDepartmentByCode(DepartmentCode.SECURITY, {
      ...payload,
      title: 'Lost & found claim to verify',
    });

    return this.findOne(id, user);
  }

  async resolveClaim(id: string, dto: ResolveClaimDto, user: AuthUser) {
    const item = await this.getItem(id);
    await this.assertReporterOrModerator(item, user);

    if (item.status !== LostFoundStatus.CLAIMED || !item.claimedById) {
      throw new BadRequestException('There is no pending claim on this item');
    }

    const claimantId = item.claimedById;
    if (dto.decision === 'APPROVE') {
      item.status = LostFoundStatus.RETURNED;
      item.resolvedAt = new Date();
      item.resolvedById = user.id;
    } else {
      item.status = LostFoundStatus.OPEN;
      item.claimedById = null;
      item.claimMessage = null;
      item.claimedAt = null;
    }
    await this.itemRepository.save(item);

    await this.notifications.notifyUser(claimantId, {
      title: dto.decision === 'APPROVE' ? 'Claim approved' : 'Claim not accepted',
      message:
        dto.decision === 'APPROVE'
          ? `Your claim for "${item.title}" was verified. Collect it from the Security office.`
          : `Your claim for "${item.title}" could not be verified.`,
      type: dto.decision === 'APPROVE' ? 'SUCCESS' : 'WARNING',
      relatedEntityType: 'LostFoundItem',
      relatedEntityId: id,
    });
    if (user.id !== item.reportedById) {
      await this.notifications.notifyUser(item.reportedById, {
        title: dto.decision === 'APPROVE' ? 'Item returned' : 'Claim rejected by Security',
        message: `"${item.title}" claim was ${dto.decision === 'APPROVE' ? 'approved' : 'rejected'}.`,
        type: 'INFO',
        relatedEntityType: 'LostFoundItem',
        relatedEntityId: id,
      });
    }

    return this.findOne(id, user);
  }

  async close(id: string, user: AuthUser) {
    const item = await this.getItem(id);
    await this.assertReporterOrModerator(item, user);

    if ([LostFoundStatus.RETURNED, LostFoundStatus.CLOSED].includes(item.status)) {
      throw new BadRequestException('Item is already resolved');
    }
    const claimantId = item.claimedById;
    item.status = LostFoundStatus.CLOSED;
    item.resolvedAt = new Date();
    item.resolvedById = user.id;
    await this.itemRepository.save(item);

    if (claimantId) {
      await this.notifications.notifyUser(claimantId, {
        title: 'Item listing closed',
        message: `"${item.title}" was closed before your claim was verified.`,
        type: 'WARNING',
        relatedEntityType: 'LostFoundItem',
        relatedEntityId: id,
      });
    }
    return this.findOne(id, user);
  }

  // ------------------------------------------------------------ helpers

  private async getItem(id: string) {
    const item = await this.itemRepository.findOne({ where: { id } });
    if (!item) throw new NotFoundException('Item not found');
    return item;
  }

  /** Admins and officers of the Security department moderate lost & found. */
  private async isModerator(user: AuthUser) {
    if (user.role === UserRole.ADMIN) return true;
    if (user.role !== UserRole.DEPARTMENT_OFFICER || !user.departmentId) return false;
    const dept = await this.departmentRepository.findOne({ where: { id: user.departmentId } });
    return dept?.code === DepartmentCode.SECURITY;
  }

  private async assertReporterOrModerator(item: LostFoundItem, user: AuthUser) {
    if (item.reportedById === user.id) return;
    if (await this.isModerator(user)) return;
    throw new ForbiddenException('Only the reporter or Security staff can do this');
  }

  /**
   * Public board shows the item; contact details (e-mail) and the claim message
   * are only visible to the reporter, the claimant and Security staff.
   */
  private present(item: LostFoundItem, user: AuthUser, moderator: boolean) {
    const involved = moderator || item.reportedById === user.id || item.claimedById === user.id;
    const person = (u: { id: string; name: string; email?: string } | null | undefined) =>
      u ? { id: u.id, name: u.name, ...(involved ? { email: u.email } : {}) } : null;

    return {
      ...item,
      reportedBy: person(item.reportedBy),
      claimedBy: involved ? person(item.claimedBy) : item.claimedById ? { name: 'Someone' } : null,
      claimMessage: involved ? item.claimMessage : null,
      resolvedBy: item.resolvedBy ? { id: item.resolvedBy.id, name: item.resolvedBy.name } : null,
      permissions: {
        canClaim: item.status === LostFoundStatus.OPEN && item.reportedById !== user.id,
        canResolve: item.reportedById === user.id || moderator,
        isReporter: item.reportedById === user.id,
        isModerator: moderator,
      },
    };
  }
}
