import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types, type HydratedDocument } from 'mongoose';

export const LEASE_STATUSES = ['active', 'ended', 'terminated'] as const;
export type LeaseStatus = (typeof LEASE_STATUSES)[number];

@Schema({ timestamps: true })
export class Lease {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  ownerId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Property', required: true, index: true })
  propertyId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Tenant', required: true, index: true })
  tenantId: Types.ObjectId;

  @Prop({ required: true })
  startDate: Date;

  @Prop({ required: true })
  endDate: Date;

  /** kuruş, first contract year */
  @Prop({ required: true, min: 1 })
  monthlyRent: number;

  @Prop({ required: true, min: 1, max: 31 })
  dueDay: number;

  @Prop({ default: 0, min: 0 })
  annualIncreasePercent: number;

  /** kuruş */
  @Prop({ default: 0, min: 0 })
  deposit: number;

  @Prop({ required: true, enum: LEASE_STATUSES, default: 'active', index: true })
  status: LeaseStatus;

  @Prop()
  terminatedAt?: Date;
}

export type LeaseDocument = HydratedDocument<Lease>;
export const LeaseSchema = SchemaFactory.createForClass(Lease);
LeaseSchema.index({ ownerId: 1, propertyId: 1, status: 1 });
