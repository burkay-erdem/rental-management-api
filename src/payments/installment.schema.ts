import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types, type HydratedDocument } from 'mongoose';
import type { InstallmentStatus } from './payment-allocation.js';

export const INSTALLMENT_STATUSES: InstallmentStatus[] = ['pending', 'partial', 'paid', 'overdue'];

/** One monthly rent obligation generated from a lease. */
@Schema({ timestamps: true })
export class Installment {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  ownerId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Lease', required: true })
  leaseId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Property', required: true })
  propertyId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Tenant', required: true })
  tenantId: Types.ObjectId;

  /** YYYY-MM */
  @Prop({ required: true })
  period: string;

  @Prop({ required: true })
  dueDate: Date;

  /** kuruş */
  @Prop({ required: true, min: 1 })
  amount: number;

  /** kuruş */
  @Prop({ default: 0, min: 0 })
  paidAmount: number;

  @Prop({ required: true, enum: INSTALLMENT_STATUSES, default: 'pending' })
  status: InstallmentStatus;

  @Prop({ default: 0 })
  contractYear: number;
}

export type InstallmentDocument = HydratedDocument<Installment>;
export const InstallmentSchema = SchemaFactory.createForClass(Installment);
InstallmentSchema.index({ leaseId: 1, period: 1 }, { unique: true });
InstallmentSchema.index({ ownerId: 1, status: 1, dueDate: 1 });
