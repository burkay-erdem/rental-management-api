import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types, type HydratedDocument } from 'mongoose';

export const PROPERTY_TYPES = ['apartment', 'house', 'office', 'shop', 'land', 'other'] as const;
export type PropertyType = (typeof PROPERTY_TYPES)[number];

@Schema({ timestamps: true })
export class Property {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  ownerId: Types.ObjectId;

  @Prop({ required: true, trim: true })
  title: string;

  @Prop({ required: true, enum: PROPERTY_TYPES })
  type: PropertyType;

  @Prop({ required: true, trim: true })
  address: string;

  @Prop({ required: true, trim: true })
  city: string;

  @Prop({ trim: true })
  district?: string;

  /** Gross area in m². */
  @Prop()
  areaM2?: number;

  /** e.g. "2+1" */
  @Prop({ trim: true })
  rooms?: string;

  @Prop({ default: false })
  archived: boolean;
}

export type PropertyDocument = HydratedDocument<Property>;
export const PropertySchema = SchemaFactory.createForClass(Property);
PropertySchema.index({ ownerId: 1, city: 1 });
