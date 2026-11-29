import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Installment, InstallmentSchema } from '../payments/installment.schema.js';
import { PropertiesModule } from '../properties/properties.module.js';
import { TenantsModule } from '../tenants/tenants.module.js';
import { Lease, LeaseSchema } from './lease.schema.js';
import { LeasesController } from './leases.controller.js';
import { LeasesService } from './leases.service.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Lease.name, schema: LeaseSchema },
      { name: Installment.name, schema: InstallmentSchema },
    ]),
    PropertiesModule,
    TenantsModule,
  ],
  controllers: [LeasesController],
  providers: [LeasesService],
  exports: [LeasesService],
})
export class LeasesModule {}
