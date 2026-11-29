import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Types, type Model } from 'mongoose';
import { PropertiesService } from '../properties/properties.service.js';
import type { CreateExpenseDto } from './expense.dto.js';
import { Expense, type ExpenseDocument } from './expense.schema.js';

@Injectable()
export class ExpensesService {
  constructor(
    @InjectModel(Expense.name) private readonly expenses: Model<Expense>,
    private readonly properties: PropertiesService,
  ) {}

  async create(ownerId: string, dto: CreateExpenseDto): Promise<ExpenseDocument> {
    await this.properties.findOne(ownerId, dto.propertyId);
    return this.expenses.create({
      ...dto,
      ownerId: new Types.ObjectId(ownerId),
      propertyId: new Types.ObjectId(dto.propertyId),
    });
  }

  findAll(ownerId: string, filter: { propertyId?: string; from?: Date; to?: Date } = {}): Promise<ExpenseDocument[]> {
    const query: Record<string, unknown> = { ownerId: new Types.ObjectId(ownerId) };
    if (filter.propertyId) query.propertyId = new Types.ObjectId(filter.propertyId);
    if (filter.from || filter.to) {
      query.date = { ...(filter.from && { $gte: filter.from }), ...(filter.to && { $lte: filter.to }) };
    }
    return this.expenses.find(query).sort({ date: -1 }).exec();
  }

  async remove(ownerId: string, id: string): Promise<void> {
    const res = await this.expenses.deleteOne({ _id: id, ownerId: new Types.ObjectId(ownerId) });
    if (res.deletedCount === 0) throw new NotFoundException('Expense not found');
  }
}
