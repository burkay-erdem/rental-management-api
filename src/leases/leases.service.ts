import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Types, type Model } from 'mongoose';
import { Installment } from '../payments/installment.schema.js';
import { PropertiesService } from '../properties/properties.service.js';
import { TenantsService } from '../tenants/tenants.service.js';
import type { CreateLeaseDto } from './lease.dto.js';
import { Lease, type LeaseDocument } from './lease.schema.js';
import { generateRentSchedule } from './rent-schedule.js';

@Injectable()
export class LeasesService {
  constructor(
    @InjectModel(Lease.name) private readonly leases: Model<Lease>,
    @InjectModel(Installment.name) private readonly installments: Model<Installment>,
    private readonly properties: PropertiesService,
    private readonly tenants: TenantsService,
  ) {}

  /**
   * Creates a lease and its full rent schedule. A property can only have one
   * active lease whose dates overlap with the new one.
   */
  async create(ownerId: string, dto: CreateLeaseDto): Promise<LeaseDocument> {
    const owner = new Types.ObjectId(ownerId);
    // Both lookups are owner-scoped, so a user cannot attach someone else's property or tenant.
    await this.properties.findOne(ownerId, dto.propertyId);
    await this.tenants.findOne(ownerId, dto.tenantId);

    let schedule;
    try {
      schedule = generateRentSchedule(dto);
    } catch (err) {
      throw new BadRequestException((err as Error).message);
    }

    const overlapping = await this.leases.exists({
      ownerId: owner,
      propertyId: new Types.ObjectId(dto.propertyId),
      status: 'active',
      startDate: { $lte: dto.endDate },
      endDate: { $gte: dto.startDate },
    });
    if (overlapping) throw new ConflictException('This property already has an active lease for these dates');

    const lease = await this.leases.create({
      ...dto,
      ownerId: owner,
      propertyId: new Types.ObjectId(dto.propertyId),
      tenantId: new Types.ObjectId(dto.tenantId),
      annualIncreasePercent: dto.annualIncreasePercent ?? 0,
      deposit: dto.deposit ?? 0,
      status: 'active',
    });

    try {
      await this.installments.insertMany(
        schedule.map((s) => ({
          ownerId: owner,
          leaseId: lease._id,
          propertyId: lease.propertyId,
          tenantId: lease.tenantId,
          period: s.period,
          dueDate: s.dueDate,
          amount: s.amount,
          contractYear: s.contractYear,
        })),
      );
    } catch (err) {
      // No multi-document transaction on a standalone MongoDB: compensate instead.
      await this.leases.deleteOne({ _id: lease._id });
      await this.installments.deleteMany({ leaseId: lease._id });
      throw err;
    }

    return lease;
  }

  findAll(ownerId: string, filter: { status?: string; propertyId?: string } = {}): Promise<LeaseDocument[]> {
    const query: Record<string, unknown> = { ownerId: new Types.ObjectId(ownerId) };
    if (filter.status) query.status = filter.status;
    if (filter.propertyId) query.propertyId = new Types.ObjectId(filter.propertyId);
    return this.leases
      .find(query)
      .populate('propertyId', 'title city district')
      .populate('tenantId', 'fullName phone')
      .sort({ startDate: -1 })
      .exec();
  }

  async findOne(ownerId: string, id: string): Promise<LeaseDocument> {
    const lease = await this.leases.findOne({ _id: id, ownerId: new Types.ObjectId(ownerId) }).exec();
    if (!lease) throw new NotFoundException('Lease not found');
    return lease;
  }

  /** Ends a lease early. Unpaid installments due after the termination date are removed. */
  async terminate(ownerId: string, id: string, terminationDate: Date): Promise<LeaseDocument> {
    const lease = await this.findOne(ownerId, id);
    if (lease.status !== 'active') throw new ConflictException(`Lease is already ${lease.status}`);
    if (terminationDate < lease.startDate || terminationDate > lease.endDate) {
      throw new BadRequestException('terminationDate must be within the lease period');
    }

    await this.installments.deleteMany({ leaseId: lease._id, dueDate: { $gt: terminationDate }, paidAmount: 0 });
    lease.status = 'terminated';
    lease.terminatedAt = terminationDate;
    return lease.save();
  }

  /** Marks leases whose end date has passed as ended. Called by the daily job. */
  async closeExpired(now = new Date()): Promise<number> {
    const res = await this.leases.updateMany({ status: 'active', endDate: { $lt: now } }, { status: 'ended' });
    return res.modifiedCount;
  }
}
