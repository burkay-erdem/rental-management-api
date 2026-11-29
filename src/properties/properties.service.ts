import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Types, type Model } from 'mongoose';
import type { CreatePropertyDto, UpdatePropertyDto } from './property.dto.js';
import { Property, type PropertyDocument } from './property.schema.js';

@Injectable()
export class PropertiesService {
  constructor(@InjectModel(Property.name) private readonly properties: Model<Property>) {}

  create(ownerId: string, dto: CreatePropertyDto): Promise<PropertyDocument> {
    return this.properties.create({ ...dto, ownerId: new Types.ObjectId(ownerId) });
  }

  findAll(ownerId: string, opts: { city?: string; includeArchived?: boolean } = {}): Promise<PropertyDocument[]> {
    const filter: Record<string, unknown> = { ownerId: new Types.ObjectId(ownerId) };
    if (opts.city) filter.city = opts.city;
    if (!opts.includeArchived) filter.archived = false;
    return this.properties.find(filter).sort({ createdAt: -1 }).exec();
  }

  async findOne(ownerId: string, id: string): Promise<PropertyDocument> {
    const property = await this.properties.findOne({ _id: id, ownerId: new Types.ObjectId(ownerId) }).exec();
    if (!property) throw new NotFoundException('Property not found');
    return property;
  }

  async update(ownerId: string, id: string, dto: UpdatePropertyDto): Promise<PropertyDocument> {
    const property = await this.properties
      .findOneAndUpdate({ _id: id, ownerId: new Types.ObjectId(ownerId) }, dto, { new: true, runValidators: true })
      .exec();
    if (!property) throw new NotFoundException('Property not found');
    return property;
  }
}
