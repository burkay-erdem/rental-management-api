import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types, type HydratedDocument } from 'mongoose';

/** Typical landlord costs in Turkey: emlak vergisi, aidat, DASK, maintenance… */
export const EXPENSE_CATEGORIES = ['maintenance', 'property_tax', 'dues', 'insurance', 'utilities', 'commission', 'other'] as const;
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

@Schema({ timestamps: true })
export class Expense {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  ownerId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Property', required: true })
  propertyId: Types.ObjectId;

  @Prop({ required: true, enum: EXPENSE_CATEGORIES })
  category: ExpenseCategory;

  /** kuruş */
  @Prop({ required: true, min: 1 })
  amount: number;

  @Prop({ required: true })
  date: Date;

  @Prop({ trim: true })
  description?: string;
}

export type ExpenseDocument = HydratedDocument<Expense>;
export const ExpenseSchema = SchemaFactory.createForClass(Expense);
ExpenseSchema.index({ ownerId: 1, date: 1 });
