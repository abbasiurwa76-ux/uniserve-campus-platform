import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder, ObjectLiteral } from 'typeorm';
import { Complaint } from '../database/entities/complaint.entity';
import { Booking } from '../database/entities/booking.entity';
import { MaintenanceRequest } from '../database/entities/maintenance-request.entity';
import { TransportRequest } from '../database/entities/transport-request.entity';
import { LostFoundItem } from '../database/entities/lost-found-item.entity';
import { Department } from '../database/entities/department.entity';
import { User } from '../database/entities/user.entity';
import { Notification } from '../database/entities/notification.entity';
import { CampusEvent } from '../database/entities/campus-event.entity';
import {
  BookingStatus,
  ComplaintStatus,
  DepartmentCode,
  LostFoundStatus,
  MaintenanceStatus,
  TransportStatus,
  UserRole,
} from '../common/enums';
import { AuthUser } from '../common/types/auth-user';

const OPEN_COMPLAINT = [
  ComplaintStatus.SUBMITTED,
  ComplaintStatus.ASSIGNED,
  ComplaintStatus.IN_PROGRESS,
  ComplaintStatus.REOPENED,
];

type Counts = Record<string, number>;

/**
 * One endpoint, three views:
 *  - STUDENT / FACULTY: my requests across every service
 *  - DEPARTMENT_OFFICER: my department's queue, SLA and satisfaction
 *  - ADMIN: campus-wide analytics incl. AI routing quality
 */
@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(Complaint) private readonly complaints: Repository<Complaint>,
    @InjectRepository(Booking) private readonly bookings: Repository<Booking>,
    @InjectRepository(MaintenanceRequest)
    private readonly maintenance: Repository<MaintenanceRequest>,
    @InjectRepository(TransportRequest) private readonly transport: Repository<TransportRequest>,
    @InjectRepository(LostFoundItem) private readonly lostFound: Repository<LostFoundItem>,
    @InjectRepository(Department) private readonly departments: Repository<Department>,
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(Notification) private readonly notifications: Repository<Notification>,
    @InjectRepository(CampusEvent) private readonly events: Repository<CampusEvent>,
  ) {}

  async getStats(user: AuthUser) {
    if (user.role === UserRole.ADMIN) return this.adminStats();
    if (user.role === UserRole.DEPARTMENT_OFFICER) return this.departmentStats(user);
    return this.personalStats(user);
  }

  // ------------------------------------------------------------ personal

  private async personalStats(user: AuthUser) {
    const [
      complaintsByStatus,
      bookingsByStatus,
      transportByStatus,
      lostFoundMine,
      unread,
      upcomingEvents,
    ] = await Promise.all([
      this.groupCount(
        this.complaints.createQueryBuilder('c').where('c.submittedById = :id', { id: user.id }),
        'c.status',
      ),
      this.groupCount(
        this.bookings.createQueryBuilder('b').where('b.userId = :id', { id: user.id }),
        'b.status',
      ),
      this.groupCount(
        this.transport.createQueryBuilder('t').where('t.requesterId = :id', { id: user.id }),
        't.status',
      ),
      this.lostFound
        .createQueryBuilder('l')
        .where('(l.reportedById = :id OR l.claimedById = :id)', { id: user.id })
        .andWhere('l.status IN (:...active)', {
          active: [LostFoundStatus.OPEN, LostFoundStatus.CLAIMED],
        })
        .getCount(),
      this.notifications.count({ where: { userId: user.id, isRead: false } }),
      this.events
        .createQueryBuilder('e')
        .where('e.startTime > now()')
        .getCount()
        .catch(() => 0),
    ]);

    const recentComplaints = await this.complaints.find({
      where: { submittedById: user.id },
      relations: { department: true },
      order: { updatedAt: 'DESC' },
      take: 5,
    });

    return {
      scope: 'personal' as const,
      complaints: {
        byStatus: complaintsByStatus,
        open: this.sum(complaintsByStatus, OPEN_COMPLAINT),
        total: this.sum(complaintsByStatus),
      },
      bookings: {
        byStatus: bookingsByStatus,
        pending: bookingsByStatus[BookingStatus.PENDING] ?? 0,
        total: this.sum(bookingsByStatus),
      },
      transport: {
        byStatus: transportByStatus,
        pending: transportByStatus[TransportStatus.PENDING] ?? 0,
        total: this.sum(transportByStatus),
      },
      lostFound: { active: lostFoundMine },
      notifications: { unread },
      events: { upcoming: upcomingEvents },
      recentComplaints: recentComplaints.map((c) => ({
        id: c.id,
        title: c.title,
        status: c.status,
        priority: c.priority,
        department: c.department?.name ?? null,
        updatedAt: c.updatedAt,
      })),
    };
  }

  // ------------------------------------------------------------ department

  private async departmentStats(user: AuthUser) {
    const department = user.departmentId
      ? await this.departments.findOne({ where: { id: user.departmentId } })
      : null;
    if (!department) {
      return {
        scope: 'department' as const,
        department: null,
        message: 'You are not assigned to a department yet.',
      };
    }

    const scoped = () =>
      this.complaints.createQueryBuilder('c').where('c.departmentId = :d', { d: department.id });

    const [byStatus, byPriority, overdue, assignedToMe, resolution, rating, trend, unread] =
      await Promise.all([
        this.groupCount(scoped(), 'c.status'),
        this.groupCount(
          scoped().andWhere('c.status IN (:...open)', { open: OPEN_COMPLAINT }),
          'c.priority',
        ),
        scoped()
          .andWhere('c.isOverdue = true')
          .andWhere('c.status IN (:...open)', { open: OPEN_COMPLAINT })
          .getCount(),
        scoped()
          .andWhere('c.assignedToId = :me', { me: user.id })
          .andWhere('c.status IN (:...open)', { open: OPEN_COMPLAINT })
          .getCount(),
        scoped()
          .select('AVG(EXTRACT(EPOCH FROM (c.resolvedAt - c.createdAt)) / 3600)', 'hours')
          .andWhere('c.resolvedAt IS NOT NULL')
          .getRawOne<{ hours: string | null }>(),
        scoped()
          .select('AVG(c.studentRating)', 'avg')
          .addSelect('COUNT(c.studentRating)::int', 'count')
          .getRawOne<{ avg: string | null; count: number }>(),
        this.dailyTrend(scoped(), 'c.createdAt', 14),
        this.notifications.count({ where: { userId: user.id, isRead: false } }),
      ]);

    // Workflow-specific queues for departments that own a service.
    const queues: Record<string, number> = {};
    if (department.code === DepartmentCode.TRANSPORT) {
      queues.transportPending = await this.transport.count({
        where: { status: TransportStatus.PENDING },
      });
      queues.transportUpcoming = await this.transport
        .createQueryBuilder('t')
        .where('t.status = :s', { s: TransportStatus.APPROVED })
        .andWhere('t.departureTime > now()')
        .getCount();
    }
    if (department.code === DepartmentCode.MAINTENANCE) {
      queues.maintenanceOpen = await this.maintenance
        .createQueryBuilder('m')
        .where('m.status IN (:...open)', {
          open: [
            MaintenanceStatus.REPORTED,
            MaintenanceStatus.ASSIGNED,
            MaintenanceStatus.IN_PROGRESS,
          ],
        })
        .getCount();
    }
    if (department.code === DepartmentCode.SECURITY) {
      queues.lostFoundOpen = await this.lostFound.count({
        where: { status: LostFoundStatus.OPEN },
      });
      queues.lostFoundClaims = await this.lostFound.count({
        where: { status: LostFoundStatus.CLAIMED },
      });
    }

    const urgentQueue = await scoped()
      .leftJoinAndSelect('c.submittedBy', 'submittedBy')
      .leftJoinAndSelect('c.assignedTo', 'assignedTo')
      .andWhere('c.status IN (:...open)', { open: OPEN_COMPLAINT })
      .orderBy(
        `CASE c.priority WHEN 'URGENT' THEN 0 WHEN 'HIGH' THEN 1 WHEN 'MEDIUM' THEN 2 ELSE 3 END`,
      )
      .addOrderBy('c.createdAt', 'ASC')
      .limit(6) // many-to-one joins only, so LIMIT is safe (take() breaks with raw ORDER BY)
      .getMany();

    return {
      scope: 'department' as const,
      department: { id: department.id, name: department.name, code: department.code },
      complaints: {
        byStatus,
        byPriority,
        open: this.sum(byStatus, OPEN_COMPLAINT),
        total: this.sum(byStatus),
        overdue,
        assignedToMe,
        unassigned: await scoped()
          .andWhere('c.assignedToId IS NULL')
          .andWhere('c.status IN (:...open)', { open: OPEN_COMPLAINT })
          .getCount(),
        avgResolutionHours: resolution?.hours ? Number(Number(resolution.hours).toFixed(1)) : null,
        avgRating: rating?.avg ? Number(Number(rating.avg).toFixed(2)) : null,
        ratingCount: rating?.count ?? 0,
        trend,
      },
      queues,
      notifications: { unread },
      urgentQueue: urgentQueue.map((c) => ({
        id: c.id,
        title: c.title,
        status: c.status,
        priority: c.priority,
        isOverdue: c.isOverdue,
        submittedBy: c.submittedBy?.name,
        assignedTo: c.assignedTo?.name ?? null,
        createdAt: c.createdAt,
      })),
    };
  }

  // ------------------------------------------------------------ admin

  private async adminStats() {
    const [
      usersByRole,
      complaintsByStatus,
      byDepartment,
      ai,
      overdue,
      unrouted,
      bookingsPending,
      maintenanceOpen,
      transportPending,
      lostFoundActive,
      trend,
    ] = await Promise.all([
      this.groupCount(this.users.createQueryBuilder('u').where('u.isActive = true'), 'u.role'),
      this.groupCount(this.complaints.createQueryBuilder('c'), 'c.status'),
      this.complaints
        .createQueryBuilder('c')
        .leftJoin('c.department', 'd')
        .select("COALESCE(d.name, 'Unrouted')", 'department')
        .addSelect('COUNT(*)::int', 'total')
        .addSelect(
          `COUNT(*) FILTER (WHERE c.status IN ('SUBMITTED','ASSIGNED','IN_PROGRESS','REOPENED'))::int`,
          'open',
        )
        .addSelect(`COUNT(*) FILTER (WHERE c.isOverdue = true)::int`, 'overdue')
        .addSelect('ROUND(AVG(c.studentRating)::numeric, 2)', 'avgRating')
        .groupBy('d.name')
        .orderBy('total', 'DESC')
        .getRawMany(),
      this.complaints
        .createQueryBuilder('c')
        .select('COUNT(*) FILTER (WHERE c.aiConfidence IS NOT NULL)::int', 'classified')
        .addSelect(
          'COUNT(*) FILTER (WHERE c.aiConfidence IS NOT NULL AND c.departmentId IS NOT NULL AND c.predictedDepartment IS NOT NULL)::int',
          'autoRouted',
        )
        .addSelect('ROUND(AVG(c.aiConfidence)::numeric, 3)', 'avgConfidence')
        .addSelect(
          // Agreement: final department (after any human re-routing) equals the AI prediction.
          `COUNT(*) FILTER (WHERE c.predictedDepartment IS NOT NULL AND d.name = c.predictedDepartment)::int`,
          'agreed',
        )
        .addSelect(
          `COUNT(*) FILTER (WHERE c.predictedDepartment IS NOT NULL AND c.departmentId IS NOT NULL)::int`,
          'withFinal',
        )
        .leftJoin('c.department', 'd')
        .getRawOne(),
      this.complaints
        .createQueryBuilder('c')
        .where('c.isOverdue = true')
        .andWhere('c.status IN (:...open)', { open: OPEN_COMPLAINT })
        .getCount(),
      this.complaints
        .createQueryBuilder('c')
        .where('c.departmentId IS NULL')
        .andWhere('c.status IN (:...open)', { open: OPEN_COMPLAINT })
        .getCount(),
      this.bookings.count({ where: { status: BookingStatus.PENDING } }),
      this.maintenance
        .createQueryBuilder('m')
        .where('m.status IN (:...open)', {
          open: [
            MaintenanceStatus.REPORTED,
            MaintenanceStatus.ASSIGNED,
            MaintenanceStatus.IN_PROGRESS,
          ],
        })
        .getCount(),
      this.transport.count({ where: { status: TransportStatus.PENDING } }),
      this.lostFound
        .createQueryBuilder('l')
        .where('l.status IN (:...active)', {
          active: [LostFoundStatus.OPEN, LostFoundStatus.CLAIMED],
        })
        .getCount(),
      this.dailyTrend(this.complaints.createQueryBuilder('c'), 'c.createdAt', 14),
    ]);

    const classified = Number(ai?.classified ?? 0);
    const withFinal = Number(ai?.withFinal ?? 0);

    return {
      scope: 'admin' as const,
      users: { byRole: usersByRole, total: this.sum(usersByRole) },
      complaints: {
        byStatus: complaintsByStatus,
        open: this.sum(complaintsByStatus, OPEN_COMPLAINT),
        total: this.sum(complaintsByStatus),
        overdue,
        unrouted,
        byDepartment: byDepartment.map((r) => ({
          department: r.department,
          total: Number(r.total),
          open: Number(r.open),
          overdue: Number(r.overdue),
          avgRating: r.avgRating !== null ? Number(r.avgRating) : null,
        })),
        trend,
      },
      ai: {
        classified,
        autoRouted: Number(ai?.autoRouted ?? 0),
        autoRouteRate: classified ? Number((Number(ai.autoRouted) / classified).toFixed(3)) : null,
        avgConfidence:
          ai?.avgConfidence !== null && ai?.avgConfidence !== undefined
            ? Number(ai.avgConfidence)
            : null,
        // How often humans kept the AI's department (proxy for real-world accuracy).
        agreementRate: withFinal ? Number((Number(ai.agreed) / withFinal).toFixed(3)) : null,
      },
      queues: { bookingsPending, maintenanceOpen, transportPending, lostFoundActive },
    };
  }

  // ------------------------------------------------------------ helpers

  private async groupCount<T extends ObjectLiteral>(
    qb: SelectQueryBuilder<T>,
    column: string,
  ): Promise<Counts> {
    const rows = await qb
      .select(column, 'key')
      .addSelect('COUNT(*)::int', 'count')
      .groupBy(column)
      .getRawMany<{ key: string; count: number }>();
    return Object.fromEntries(rows.map((r) => [r.key, Number(r.count)]));
  }

  /** Counts per day for the last `days` days, zero-filled for charting. */
  private async dailyTrend<T extends ObjectLiteral>(
    qb: SelectQueryBuilder<T>,
    column: string,
    days: number,
  ) {
    const rows = await qb
      .select(`TO_CHAR(DATE_TRUNC('day', ${column}), 'YYYY-MM-DD')`, 'day')
      .addSelect('COUNT(*)::int', 'count')
      .andWhere(`${column} >= now() - interval '${days} days'`)
      .groupBy('day')
      .getRawMany<{ day: string; count: number }>();
    const map = new Map(rows.map((r) => [r.day, Number(r.count)]));
    const result: Array<{ date: string; count: number }> = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      // Local calendar date: timestamps are stored in server-local time, so
      // toISOString() (UTC) would put late-evening/early-morning items on the wrong day.
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      result.push({ date: key, count: map.get(key) ?? 0 });
    }
    return result;
  }

  private sum(counts: Counts, keys?: string[]) {
    return Object.entries(counts)
      .filter(([k]) => !keys || keys.includes(k))
      .reduce((acc, [, v]) => acc + v, 0);
  }
}
