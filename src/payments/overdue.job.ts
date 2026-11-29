import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { LeasesService } from '../leases/leases.service.js';
import { PaymentsService } from './payments.service.js';

@Injectable()
export class OverdueJob {
  private readonly logger = new Logger(OverdueJob.name);

  constructor(
    private readonly payments: PaymentsService,
    private readonly leases: LeasesService,
  ) {}

  /** Every day at 06:00 Turkey time: flag late rent and close expired leases. */
  @Cron('0 6 * * *', { name: 'daily-rent-check', timeZone: 'Europe/Istanbul' })
  async run(): Promise<void> {
    const overdue = await this.payments.markOverdue();
    const ended = await this.leases.closeExpired();
    this.logger.log(`Daily check: ${overdue} installment(s) marked overdue, ${ended} lease(s) ended`);
    // Hook for notifications (SMS / e-mail / push) to tenants and owners goes here.
  }
}
