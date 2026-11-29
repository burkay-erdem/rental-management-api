import { Inject, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Types, type Model } from 'mongoose';
import { APP_CONFIG } from '../config/app-config.module.js';
import type { AppConfig } from '../config/env.js';
import { LeasesService } from '../leases/leases.service.js';
import { Installment, type InstallmentDocument } from './installment.schema.js';
import { allocatePayment, daysLate, deriveStatus, type InstallmentStatus } from './payment-allocation.js';
import type { RecordPaymentDto } from './payment.dto.js';
import { Payment, type PaymentDocument } from './payment.schema.js';

export interface InstallmentFilter {
  status?: InstallmentStatus;
  leaseId?: string;
  propertyId?: string;
  from?: Date;
  to?: Date;
}

export interface OverdueItem {
  installmentId: string;
  leaseId: string;
  tenant: unknown;
  property: unknown;
  period: string;
  dueDate: Date;
  outstanding: number;
  daysLate: number;
}

@Injectable()
export class PaymentsService {
  constructor(
    @InjectModel(Installment.name) private readonly installments: Model<Installment>,
    @InjectModel(Payment.name) private readonly payments: Model<Payment>,
    private readonly leases: LeasesService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  findInstallments(ownerId: string, filter: InstallmentFilter = {}): Promise<InstallmentDocument[]> {
    const query: Record<string, unknown> = { ownerId: new Types.ObjectId(ownerId) };
    if (filter.status) query.status = filter.status;
    if (filter.leaseId) query.leaseId = new Types.ObjectId(filter.leaseId);
    if (filter.propertyId) query.propertyId = new Types.ObjectId(filter.propertyId);
    if (filter.from || filter.to) {
      query.dueDate = { ...(filter.from && { $gte: filter.from }), ...(filter.to && { $lte: filter.to }) };
    }
    return this.installments.find(query).sort({ dueDate: 1 }).exec();
  }

  /**
   * Records a payment against a lease and spreads it over the oldest open
   * installments. Any surplus is kept on the payment as `unallocated`.
   */
  async recordPayment(ownerId: string, leaseId: string, dto: RecordPaymentDto): Promise<PaymentDocument> {
    const lease = await this.leases.findOne(ownerId, leaseId);
    const paidAt = dto.paidAt ?? new Date();

    const open = await this.installments
      .find({ leaseId: lease._id, $expr: { $lt: ['$paidAmount', '$amount'] } })
      .sort({ dueDate: 1 })
      .exec();

    const { allocations, unallocated } = allocatePayment(
      open.map((i) => ({ id: i.id, dueDate: i.dueDate, amount: i.amount, paidAmount: i.paidAmount })),
      dto.amount,
    );

    const byId = new Map(open.map((i) => [i.id, i]));
    const now = new Date();
    if (allocations.length > 0) {
      await this.installments.bulkWrite(
        allocations.map((a) => {
          const inst = byId.get(a.installmentId)!;
          const paidAmount = inst.paidAmount + a.amount;
          return {
            updateOne: {
              // Guard against a concurrent payment having changed paidAmount meanwhile.
              filter: { _id: inst._id, paidAmount: inst.paidAmount },
              update: {
                $set: {
                  paidAmount,
                  status: deriveStatus({ ...inst.toObject(), paidAmount }, now, this.config.overdueGraceDays),
                },
              },
            },
          };
        }),
      );
    }

    return this.payments.create({
      ownerId: new Types.ObjectId(ownerId),
      leaseId: lease._id,
      propertyId: lease.propertyId,
      amount: dto.amount,
      paidAt,
      method: dto.method,
      note: dto.note,
      allocations: allocations.map((a) => ({ installmentId: new Types.ObjectId(a.installmentId), amount: a.amount })),
      unallocated,
    });
  }

  findPayments(ownerId: string, leaseId?: string): Promise<PaymentDocument[]> {
    const query: Record<string, unknown> = { ownerId: new Types.ObjectId(ownerId) };
    if (leaseId) query.leaseId = new Types.ObjectId(leaseId);
    return this.payments.find(query).sort({ paidAt: -1 }).exec();
  }

  /** Overdue installments with tenant and property info, most late first. */
  async overdue(ownerId: string, today = new Date()): Promise<OverdueItem[]> {
    const items = await this.installments
      .find({ ownerId: new Types.ObjectId(ownerId), status: 'overdue' })
      .populate('tenantId', 'fullName phone email')
      .populate('propertyId', 'title city district')
      .sort({ dueDate: 1 })
      .exec();

    return items.map((i) => ({
      installmentId: i.id,
      leaseId: String(i.leaseId),
      tenant: i.tenantId,
      property: i.propertyId,
      period: i.period,
      dueDate: i.dueDate,
      outstanding: i.amount - i.paidAmount,
      daysLate: daysLate(i.dueDate, today),
    }));
  }

  /** Flags unpaid installments past due + grace period as overdue. Returns the number updated. */
  async markOverdue(now = new Date()): Promise<number> {
    const threshold = new Date(now.getTime() - this.config.overdueGraceDays * 86_400_000);
    const res = await this.installments.updateMany(
      { status: { $in: ['pending', 'partial'] }, dueDate: { $lt: threshold } },
      { $set: { status: 'overdue' } },
    );
    return res.modifiedCount;
  }
}
