import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Types, type Model } from 'mongoose';
import type { CreateTenantDto, UpdateTenantDto } from './tenant.dto.js';
import { Tenant, type TenantDocument } from './tenant.schema.js';

@Injectable()
export class TenantsService {
  constructor(@InjectModel(Tenant.name) private readonly tenants: Model<Tenant>) {}

  create(ownerId: string, dto: CreateTenantDto): Promise<TenantDocument> {
    return this.tenants.create({ ...dto, ownerId: new Types.ObjectId(ownerId) });
  }

  findAll(ownerId: string, search?: string): Promise<TenantDocument[]> {
    const filter: Record<string, unknown> = { ownerId: new Types.ObjectId(ownerId) };
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [{ fullName: new RegExp(escaped, 'i') }, { phone: new RegExp(escaped) }];
    }
    return this.tenants.find(filter).sort({ fullName: 1 }).exec();
  }

  async findOne(ownerId: string, id: string): Promise<TenantDocument> {
    const tenant = await this.tenants.findOne({ _id: id, ownerId: new Types.ObjectId(ownerId) }).exec();
    if (!tenant) throw new NotFoundException('Tenant not found');
    return tenant;
  }

  async update(ownerId: string, id: string, dto: UpdateTenantDto): Promise<TenantDocument> {
    const tenant = await this.tenants
      .findOneAndUpdate({ _id: id, ownerId: new Types.ObjectId(ownerId) }, dto, { new: true, runValidators: true })
      .exec();
    if (!tenant) throw new NotFoundException('Tenant not found');
    return tenant;
  }
}
