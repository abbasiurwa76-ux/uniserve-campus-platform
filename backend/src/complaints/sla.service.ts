import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In, Not } from 'typeorm';
import { Complaint } from '../database/entities/complaint.entity';
import { ComplaintStatus, Priority } from '../common/enums';

// SLA policies (in hours)
const SLA_POLICIES = {
  [Priority.URGENT]: {
    responseTime: 1, // 1 hour
    resolutionTime: 24, // 24 hours
  },
  [Priority.HIGH]: {
    responseTime: 4,
    resolutionTime: 48,
  },
  [Priority.MEDIUM]: {
    responseTime: 8,
    resolutionTime: 72,
  },
  [Priority.LOW]: {
    responseTime: 24,
    resolutionTime: 120,
  },
};

@Injectable()
export class SlaService {
  private readonly logger = new Logger(SlaService.name);

  constructor(
    @InjectRepository(Complaint)
    private readonly complaintRepository: Repository<Complaint>,
  ) {}

  @Cron(CronExpression.EVERY_HOUR)
  async checkSlaViolations() {
    this.logger.log('Running SLA violation check...');

    try {
      const openComplaints = await this.complaintRepository.find({
        where: {
          status: In([
            ComplaintStatus.SUBMITTED,
            ComplaintStatus.ASSIGNED,
            ComplaintStatus.IN_PROGRESS,
            ComplaintStatus.REOPENED,
          ]),
        },
      });

      let violationsFound = 0;

      for (const complaint of openComplaints) {
        const now = new Date();
        const createdAt = new Date(complaint.createdAt);
        const hoursSinceCreated =
          (now.getTime() - createdAt.getTime()) / (1000 * 60 * 60);

        const slaPolicy = SLA_POLICIES[complaint.priority] || SLA_POLICIES[Priority.MEDIUM];

        // Check if complaint is overdue
        const isOverdue = hoursSinceCreated > slaPolicy.resolutionTime;

        if (isOverdue && !complaint.isOverdue) {
          complaint.isOverdue = true;

          // Set due date if not already set
          if (!complaint.dueDate) {
            const dueDate = new Date(createdAt);
            dueDate.setHours(dueDate.getHours() + slaPolicy.resolutionTime);
            complaint.dueDate = dueDate;
          }

          await this.complaintRepository.save(complaint);
          violationsFound++;

          this.logger.warn(
            `SLA violation for complaint ${complaint.id}: ${hoursSinceCreated.toFixed(1)}h since creation (limit: ${slaPolicy.resolutionTime}h)`,
          );
        } else if (!complaint.dueDate) {
          // Set due date for all open complaints
          const dueDate = new Date(createdAt);
          dueDate.setHours(dueDate.getHours() + slaPolicy.resolutionTime);
          complaint.dueDate = dueDate;
          await this.complaintRepository.save(complaint);
        }
      }

      this.logger.log(
        `SLA check completed. ${violationsFound} new violations found out of ${openComplaints.length} open complaints.`,
      );
    } catch (error) {
      this.logger.error('Error during SLA check:', error);
    }
  }

  getSlaPolicy(priority: Priority) {
    return SLA_POLICIES[priority] || SLA_POLICIES[Priority.MEDIUM];
  }

  calculateDueDate(createdAt: Date, priority: Priority): Date {
    const policy = this.getSlaPolicy(priority);
    const dueDate = new Date(createdAt);
    dueDate.setHours(dueDate.getHours() + policy.resolutionTime);
    return dueDate;
  }

  async getSlaStatistics() {
    const totalComplaints = await this.complaintRepository.count();

    const resolvedWithinSla = await this.complaintRepository.count({
      where: {
        status: In([ComplaintStatus.RESOLVED, ComplaintStatus.CLOSED]),
        isOverdue: false,
      },
    });

    const violatedSla = await this.complaintRepository.count({
      where: {
        isOverdue: true,
      },
    });

    const complianceRate =
      totalComplaints > 0 ? (resolvedWithinSla / totalComplaints) * 100 : 0;

    return {
      totalComplaints,
      resolvedWithinSla,
      violatedSla,
      complianceRate: parseFloat(complianceRate.toFixed(2)),
    };
  }
}
