import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDate, IsIn, IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { MONEY_DESCRIPTION } from '../common/money.js';
import { PAYMENT_METHODS, type PaymentMethod } from './payment.schema.js';

export class RecordPaymentDto {
  @ApiProperty({ example: 2500000, description: MONEY_DESCRIPTION })
  @IsInt()
  @Min(1)
  amount: number;

  @ApiPropertyOptional({ example: '2026-11-05', description: 'Defaults to now' })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  paidAt?: Date;

  @ApiProperty({ enum: PAYMENT_METHODS, example: 'bank_transfer' })
  @IsIn(PAYMENT_METHODS)
  method: PaymentMethod;

  @ApiPropertyOptional({ example: 'Kasım kirası, EFT' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}
