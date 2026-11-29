import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types, type HydratedDocument } from 'mongoose';

export const PAYMENT_METHODS = ['bank_transfer', 'cash', 'card', 'other'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

@Schema({ _id: false })
export class PaymentAllocation {
  @Prop({ type: Types.ObjectId, ref: 'Installment', required: true })
  installmentId: Types.ObjectId;

  @Prop({ required: true })
  amount: number;
}

/** A money movement received from a tenant. It may cover several installments. */
@Schema({ timestamps: true })
export class Payment {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  ownerId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Lease', required: true, index: true })
  leaseId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Property', required: true })
  propertyId: Types.ObjectId;

  /** kuruş */
  @Prop({ required: true, min: 1 })
  amount: number;

  @Prop({ required: true, index: true })
  paidAt: Date;

  @Prop({ required: true, enum: PAYMENT_METHODS })
  method: PaymentMethod;

  @Prop({ trim: true })
  note?: string;

  @Prop({ type: [SchemaFactory.createForClass(PaymentAllocation)], default: [] })
  allocations: PaymentAllocation[];

  /** Amount that exceeded all open installments (advance payment). */
  @Prop({ default: 0 })
  unallocated: number;
}

export type PaymentDocument = HydratedDocument<Payment>;
export const PaymentSchema = SchemaFactory.createForClass(Payment);
