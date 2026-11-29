import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiQuery, ApiTags } from '@nestjs/swagger';
import { CurrentUser, type AuthUser } from '../common/auth.decorators.js';
import { ParseObjectIdPipe } from '../common/parse-object-id.pipe.js';
import { INSTALLMENT_STATUSES } from './installment.schema.js';
import type { InstallmentStatus } from './payment-allocation.js';
import { RecordPaymentDto } from './payment.dto.js';
import { PaymentsService } from './payments.service.js';

@ApiTags('payments')
@ApiBearerAuth()
@Controller()
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  @Get('installments')
  @ApiQuery({ name: 'status', required: false, enum: INSTALLMENT_STATUSES })
  @ApiQuery({ name: 'leaseId', required: false })
  @ApiQuery({ name: 'propertyId', required: false })
  @ApiQuery({ name: 'from', required: false, example: '2026-01-01' })
  @ApiQuery({ name: 'to', required: false, example: '2026-12-31' })
  installments(
    @CurrentUser() user: AuthUser,
    @Query('status') status?: InstallmentStatus,
    @Query('leaseId') leaseId?: string,
    @Query('propertyId') propertyId?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.payments.findInstallments(user.userId, {
      status,
      leaseId,
      propertyId,
      from: from ? new Date(from) : undefined,
      to: to ? new Date(to) : undefined,
    });
  }

  @Get('installments/overdue')
  overdue(@CurrentUser() user: AuthUser) {
    return this.payments.overdue(user.userId);
  }

  @Post('leases/:leaseId/payments')
  record(
    @CurrentUser() user: AuthUser,
    @Param('leaseId', ParseObjectIdPipe) leaseId: string,
    @Body() dto: RecordPaymentDto,
  ) {
    return this.payments.recordPayment(user.userId, leaseId, dto);
  }

  @Get('payments')
  @ApiQuery({ name: 'leaseId', required: false })
  list(@CurrentUser() user: AuthUser, @Query('leaseId') leaseId?: string) {
    return this.payments.findPayments(user.userId, leaseId);
  }
}
