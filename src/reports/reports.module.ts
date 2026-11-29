import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Expense, ExpenseSchema } from '../expenses/expense.schema.js';
import { Lease, LeaseSchema } from '../leases/lease.schema.js';
import { Installment, InstallmentSchema } from '../payments/installment.schema.js';
import { Payment, PaymentSchema } from '../payments/payment.schema.js';
import { Property, PropertySchema } from '../properties/property.schema.js';
import { ReportsController } from './reports.controller.js';
import { ReportsService } from './reports.service.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Payment.name, schema: PaymentSchema },
      { name: Expense.name, schema: ExpenseSchema },
      { name: Installment.name, schema: InstallmentSchema },
      { name: Lease.name, schema: LeaseSchema },
      { name: Property.name, schema: PropertySchema },
    ]),
  ],
  controllers: [ReportsController],
  providers: [ReportsService],
})
export class ReportsModule {}
