import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDate, IsIn, IsInt, IsMongoId, IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { MONEY_DESCRIPTION } from '../common/money.js';
import { EXPENSE_CATEGORIES, type ExpenseCategory } from './expense.schema.js';

export class CreateExpenseDto {
  @ApiProperty()
  @IsMongoId()
  propertyId: string;

  @ApiProperty({ enum: EXPENSE_CATEGORIES, example: 'dues' })
  @IsIn(EXPENSE_CATEGORIES)
  category: ExpenseCategory;

  @ApiProperty({ example: 150000, description: MONEY_DESCRIPTION })
  @IsInt()
  @Min(1)
  amount: number;

  @ApiProperty({ example: '2026-11-01' })
  @Type(() => Date)
  @IsDate()
  date: Date;

  @ApiPropertyOptional({ example: 'Kasım aidatı' })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  description?: string;
}
