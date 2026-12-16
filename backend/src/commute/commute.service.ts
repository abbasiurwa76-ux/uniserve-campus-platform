import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, In, Repository } from 'typeorm';
import { BusRoute } from '../database/entities/bus-route.entity';
import { RidePost, RidePostType } from '../database/entities/ride-post.entity';
import { Department } from '../database/entities/department.entity';
import { DepartmentCode, ModerationStatus, UserRole } from '../common/enums';
import { AuthUser } from '../common/types/auth-user';
import { AiService } from '../ai/ai.service';
import { NotificationsService } from '../notifications/notifications.service';
import {
  CreateBusRouteDto,
  CreateRidePostDto,
  QueryPendingRidesDto,
  QueryRidePostsDto,
  ReviewRidePostDto,
  UpdateBusRouteDto,
} from './dto';

const MAX_ACTIVE_POSTS_PER_USER = 3;
const AWAITING_REVIEW = [
  ModerationStatus.PENDING,
  ModerationStatus.AI_APPROVED,
  ModerationStatus.SPAM,
];

@Injectable()
export class CommuteService {
  constructor(
    @InjectRepository(BusRoute) private readonly routes: Repository<BusRoute>,
    @InjectRepository(RidePost) private readonly rides: Repository<RidePost>,
    @InjectRepository(Department) private readonly departments: Repository<Department>,
    private readonly ai: AiService,
    private readonly notifications: NotificationsService,
  ) {}

  // ------------------------------------------------------------ bus routes

  async listRoutes(user: AuthUser) {
    const manager = await this.isTransportManager(user);
    const routes = await this.routes.find({
      where: manager ? {} : { isActive: true },
      order: { routeNumber: 'ASC' },
    });
    return { data: routes, meta: { isManager: manager } };
  }

  async createRoute(dto: CreateBusRouteDto, user: AuthUser) {
    await this.assertManager(user);
    if (await this.routes.exists({ where: { routeNumber: dto.routeNumber } })) {
      throw new ConflictException(`Route ${dto.routeNumber} already exists`);
    }
    this.assertStopOrder(dto.stops);
    return this.routes.save(this.routes.create(dto));
  }

  async updateRoute(id: string, dto: UpdateBusRouteDto, user: AuthUser) {
    await this.assertManager(user);
    const route = await this.routes.findOne({ where: { id } });
    if (!route) throw new NotFoundException('Route not found');
    if (dto.routeNumber && dto.routeNumber !== route.routeNumber) {
      if (await this.routes.exists({ where: { routeNumber: dto.routeNumber } })) {
        throw new ConflictException(`Route ${dto.routeNumber} already exists`);
      }
    }
    if (dto.stops) this.assertStopOrder(dto.stops);
    Object.assign(route, dto);
    return this.routes.save(route);
  }

  private assertStopOrder(stops: Array<{ time: string }>) {
    for (let i = 1; i < stops.length; i++) {
      if (stops[i].time < stops[i - 1].time) {
        throw new BadRequestException('Stop times must be in order along the route');
      }
    }
  }

  // ------------------------------------------------------------ ride posts

  async listRides(query: QueryRidePostsDto, user: AuthUser) {
    const qb = this.rides
      .createQueryBuilder('r')
      .leftJoinAndSelect('r.user', 'u')
      .orderBy('r.createdAt', 'DESC');

    if (query.mine) {
      qb.where('r.userId = :uid', { uid: user.id });
    } else {
      qb.where('r.moderationStatus = :approved', { approved: ModerationStatus.APPROVED }).andWhere(
        'r.isActive = true',
      );
    }
    if (query.type) qb.andWhere('r.type = :type', { type: query.type });
    if (query.area) {
      const area = `%${query.area.replace(/[%_\\]/g, '\\$&')}%`;
      qb.andWhere(
        new Brackets((w) => w.where('r.fromArea ILIKE :area').orWhere('r.toArea ILIKE :area')),
        { area },
      );
    }
    const posts = await qb.take(100).getMany();
    return posts.map((p) => this.present(p, user));
  }

  async createRide(dto: CreateRidePostDto, user: AuthUser) {
    if (dto.returnTime && dto.returnTime <= dto.departureTime) {
      throw new BadRequestException('Return time must be later than departure time');
    }
    if (dto.fromArea.trim().toLowerCase() === dto.toArea.trim().toLowerCase()) {
      throw new BadRequestException('From and To must be different places');
    }
    const active = await this.rides.count({
      where: {
        userId: user.id,
        isActive: true,
        moderationStatus: In([...AWAITING_REVIEW, ModerationStatus.APPROVED]),
      },
    });
    if (active >= MAX_ACTIVE_POSTS_PER_USER) {
      throw new BadRequestException(
        `You can have at most ${MAX_ACTIVE_POSTS_PER_USER} active ride posts. Close an old one first.`,
      );
    }

    // AI decides: clean posts go on the board now, suspicious ones wait for review.
    const review = await this.ai.autoModerate(
      `${dto.type === RidePostType.OFFER ? 'Offering ride' : 'Need ride'} ${dto.fromArea} to ${dto.toArea}`,
      [dto.notes, dto.vehicle].filter(Boolean).join(' '),
    );
    const post = await this.rides.save(
      this.rides.create({
        ...dto,
        returnTime: dto.returnTime || null,
        vehicle: dto.vehicle || null,
        notes: dto.notes || null,
        costPerMonth: dto.costPerMonth ?? null,
        userId: user.id,
        moderationStatus: review.moderationStatus,
        aiReviewNote: review.aiReviewNote,
      }),
    );

    if (review.moderationStatus === ModerationStatus.APPROVED) {
      return this.present(post, user);
    }
    await this.notifications.notifyDepartmentByCode(DepartmentCode.TRANSPORT, {
      title: 'Ride post held by AI',
      message: `${user.name}: ${dto.fromArea} → ${dto.toArea} at ${dto.departureTime}`,
      type: 'ACTION',
      relatedEntityType: 'ride_post',
      relatedEntityId: post.id,
    });
    return this.present(post, user);
  }

  async pending(query: QueryPendingRidesDto, user: AuthUser) {
    await this.assertManager(user);
    const posts = await this.rides.find({
      where: { moderationStatus: query.status ? query.status : In(AWAITING_REVIEW) },
      relations: { user: true },
      order: { createdAt: 'ASC' },
      take: 100,
    });
    return posts.map((p) => ({
      ...this.present(p, user),
      moderationStatus: p.moderationStatus,
      aiReviewNote: p.aiReviewNote,
    }));
  }

  async review(id: string, dto: ReviewRidePostDto, user: AuthUser) {
    await this.assertManager(user);
    const post = await this.rides.findOne({ where: { id } });
    if (!post) throw new NotFoundException('Ride post not found');
    if (!AWAITING_REVIEW.includes(post.moderationStatus)) {
      throw new BadRequestException('This post has already been reviewed');
    }
    if (dto.decision === 'REJECT' && !dto.reason?.trim()) {
      throw new BadRequestException('Give a reason when rejecting');
    }
    post.moderationStatus =
      dto.decision === 'APPROVE' ? ModerationStatus.APPROVED : ModerationStatus.REJECTED;
    post.rejectionReason = dto.decision === 'REJECT' ? dto.reason!.trim() : null;
    post.reviewedById = user.id;
    post.reviewedAt = new Date();
    await this.rides.save(post);

    await this.notifications.notifyUser(post.userId, {
      title: dto.decision === 'APPROVE' ? 'Ride post published' : 'Ride post not approved',
      message:
        dto.decision === 'APPROVE'
          ? `Your ${post.fromArea} → ${post.toArea} post is now visible to other students.`
          : `Reason: ${post.rejectionReason}`,
      type: dto.decision === 'APPROVE' ? 'SUCCESS' : 'WARNING',
      relatedEntityType: 'ride_post',
      relatedEntityId: post.id,
    });
    return { id: post.id, moderationStatus: post.moderationStatus };
  }

  async close(id: string, user: AuthUser) {
    const post = await this.rides.findOne({ where: { id } });
    if (!post) throw new NotFoundException('Ride post not found');
    if (post.userId !== user.id && !(await this.isTransportManager(user))) {
      throw new ForbiddenException('Only the owner can close this post');
    }
    post.isActive = false;
    await this.rides.save(post);
    return { id: post.id, isActive: false };
  }

  /** Never exposes email; status details only to the owner. */
  private present(p: RidePost, user: AuthUser) {
    const isOwner = p.userId === user.id;
    return {
      id: p.id,
      type: p.type,
      fromArea: p.fromArea,
      toArea: p.toArea,
      departureTime: p.departureTime,
      returnTime: p.returnTime,
      days: p.days,
      seats: p.seats,
      contactPhone: p.contactPhone,
      vehicle: p.vehicle,
      costPerMonth: p.costPerMonth,
      notes: p.notes,
      isActive: p.isActive,
      createdAt: p.createdAt,
      postedBy: { id: p.user?.id ?? p.userId, name: p.user?.name ?? user.name },
      isOwner,
      moderationStatus: isOwner || user.role === UserRole.ADMIN ? p.moderationStatus : undefined,
      rejectionReason: isOwner ? p.rejectionReason : undefined,
    };
  }

  private async isTransportManager(user: AuthUser) {
    if (user.role === UserRole.ADMIN) return true;
    if (user.role !== UserRole.DEPARTMENT_OFFICER || !user.departmentId) return false;
    const dept = await this.departments.findOne({ where: { id: user.departmentId } });
    return dept?.code === DepartmentCode.TRANSPORT;
  }

  private async assertManager(user: AuthUser) {
    if (!(await this.isTransportManager(user))) {
      throw new ForbiddenException('Only the admin or the Transport office can do this');
    }
  }
}
