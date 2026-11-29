import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { LeasesModule } from '../leases/leases.module.js';
import { Installment, InstallmentSchema } from './installment.schema.js';
import { OverdueJob } from './overdue.job.js';
import { Payment, PaymentSchema } from './payment.schema.js';
import { PaymentsController } from './payments.controller.js';
import { PaymentsService } from './payments.service.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Installment.name, schema: InstallmentSchema },
      { name: Payment.name, schema: PaymentSchema },
    ]),
    LeasesModule,
  ],
  controllers: [PaymentsController],
  providers: [PaymentsService, OverdueJob],
  exports: [PaymentsService],
})
export class PaymentsModule {}
