import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Types, type Model } from 'mongoose';
import { Expense } from '../expenses/expense.schema.js';
import { Lease } from '../leases/lease.schema.js';
import { Installment } from '../payments/installment.schema.js';
import { Payment } from '../payments/payment.schema.js';
import { Property } from '../properties/property.schema.js';
import { buildIncomeExpenseReport, collectionRate, type IncomeExpenseReport } from './report-builder.js';

export interface DashboardSummary {
  properties: number;
  activeLeases: number;
  /** Share of non-archived properties with an active lease, 0..1 */
  occupancyRate: number;
  thisMonth: { period: string; expected: number; collected: number };
  overdue: { count: number; amount: number };
  /** Year-to-date collection rate, 0..1 */
  collectionRateYtd: number;
}

@Injectable()
export class ReportsService {
  constructor(
    @InjectModel(Payment.name) private readonly payments: Model<Payment>,
    @InjectModel(Expense.name) private readonly expenses: Model<Expense>,
    @InjectModel(Installment.name) private readonly installments: Model<Installment>,
    @InjectModel(Lease.name) private readonly leases: Model<Lease>,
    @InjectModel(Property.name) private readonly properties: Model<Property>,
  ) {}

  async incomeExpense(ownerId: string, year: number, propertyId?: string): Promise<IncomeExpenseReport> {
    const owner = new Types.ObjectId(ownerId);
    const from = new Date(Date.UTC(year, 0, 1));
    const to = new Date(Date.UTC(year + 1, 0, 1));
    const scope = { ownerId: owner, ...(propertyId && { propertyId: new Types.ObjectId(propertyId) }) };

    const [payments, expenses] = await Promise.all([
      this.payments.find({ ...scope, paidAt: { $gte: from, $lt: to } }, { paidAt: 1, amount: 1 }).lean(),
      this.expenses.find({ ...scope, date: { $gte: from, $lt: to } }, { date: 1, amount: 1, category: 1 }).lean(),
    ]);

    return buildIncomeExpenseReport(
      year,
      payments.map((p) => ({ date: p.paidAt, amount: p.amount })),
      expenses.map((e) => ({ date: e.date, amount: e.amount, category: e.category })),
    );
  }

  async dashboard(ownerId: string, now = new Date()): Promise<DashboardSummary> {
    const owner = new Types.ObjectId(ownerId);
    const period = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
    const yearStart = new Date(Date.UTC(now.getUTCFullYear(), 0, 1));

    const [properties, activeLeaseProps, thisMonth, overdue, ytd] = await Promise.all([
      this.properties.countDocuments({ ownerId: owner, archived: false }),
      this.leases.distinct('propertyId', { ownerId: owner, status: 'active' }),
      this.installments.find({ ownerId: owner, period }, { amount: 1, paidAmount: 1 }).lean(),
      this.installments.find({ ownerId: owner, status: 'overdue' }, { amount: 1, paidAmount: 1 }).lean(),
      this.installments
        .find({ ownerId: owner, dueDate: { $gte: yearStart, $lte: now } }, { amount: 1, paidAmount: 1, dueDate: 1 })
        .lean(),
    ]);

    return {
      properties,
      activeLeases: activeLeaseProps.length,
      occupancyRate: properties === 0 ? 0 : Math.round((activeLeaseProps.length / properties) * 10_000) / 10_000,
      thisMonth: {
        period,
        expected: thisMonth.reduce((s, i) => s + i.amount, 0),
        collected: thisMonth.reduce((s, i) => s + Math.min(i.paidAmount, i.amount), 0),
      },
      overdue: { count: overdue.length, amount: overdue.reduce((s, i) => s + (i.amount - i.paidAmount), 0) },
      collectionRateYtd: collectionRate(ytd, now),
    };
  }
}
