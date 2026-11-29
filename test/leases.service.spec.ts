import { jest } from '@jest/globals';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { LeasesService } from '../src/leases/leases.service.js';

const ownerId = new Types.ObjectId().toString();
const propertyId = new Types.ObjectId().toString();
const tenantId = new Types.ObjectId().toString();

const dto = {
  propertyId,
  tenantId,
  startDate: new Date('2026-01-01T00:00:00Z'),
  endDate: new Date('2026-12-31T00:00:00Z'),
  monthlyRent: 2_500_000,
  dueDay: 5,
};

/* eslint-disable @typescript-eslint/no-explicit-any */
function setup(overrides: { overlapping?: boolean; propertyMissing?: boolean; insertFails?: boolean } = {}) {
  const leaseDoc = { _id: new Types.ObjectId(), propertyId: new Types.ObjectId(propertyId), tenantId: new Types.ObjectId(tenantId) };
  const leases = {
    exists: jest.fn(async () => (overrides.overlapping ? { _id: 'x' } : null)),
    create: jest.fn(async () => leaseDoc),
    deleteOne: jest.fn(async () => ({})),
  };
  const installments = {
    insertMany: jest.fn(async () => {
      if (overrides.insertFails) throw new Error('write failed');
      return [];
    }),
    deleteMany: jest.fn(async () => ({})),
  };
  const properties = {
    findOne: jest.fn(async () => {
      if (overrides.propertyMissing) throw new NotFoundException('Property not found');
      return {};
    }),
  };
  const tenants = { findOne: jest.fn(async () => ({})) };

  const service = new LeasesService(leases as any, installments as any, properties as any, tenants as any);
  return { service, leases, installments, properties, tenants, leaseDoc };
}

describe('LeasesService.create', () => {
  it('creates the lease and its 12 monthly installments', async () => {
    const { service, installments, leaseDoc } = setup();
    const lease = await service.create(ownerId, dto);

    expect(lease).toBe(leaseDoc);
    const rows = (installments.insertMany.mock.calls[0] as any[])[0] as any[];
    expect(rows).toHaveLength(12);
    expect(rows[0]).toMatchObject({ period: '2026-01', amount: 2_500_000, leaseId: leaseDoc._id });
  });

  it('checks ownership of the property and tenant', async () => {
    const { service, properties, tenants } = setup();
    await service.create(ownerId, dto);
    expect(properties.findOne).toHaveBeenCalledWith(ownerId, propertyId);
    expect(tenants.findOne).toHaveBeenCalledWith(ownerId, tenantId);
  });

  it('refuses a property that belongs to someone else', async () => {
    const { service, leases } = setup({ propertyMissing: true });
    await expect(service.create(ownerId, dto)).rejects.toBeInstanceOf(NotFoundException);
    expect(leases.create).not.toHaveBeenCalled();
  });

  it('refuses overlapping active leases on the same property', async () => {
    const { service, leases } = setup({ overlapping: true });
    await expect(service.create(ownerId, dto)).rejects.toBeInstanceOf(ConflictException);
    expect(leases.create).not.toHaveBeenCalled();
  });

  it('rolls the lease back if the schedule cannot be written', async () => {
    const { service, leases, installments, leaseDoc } = setup({ insertFails: true });
    await expect(service.create(ownerId, dto)).rejects.toThrow('write failed');
    expect(leases.deleteOne).toHaveBeenCalledWith({ _id: leaseDoc._id });
    expect(installments.deleteMany).toHaveBeenCalledWith({ leaseId: leaseDoc._id });
  });
});
