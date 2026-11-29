import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDate, IsInt, IsMongoId, IsNumber, IsOptional, Max, Min } from 'class-validator';
import { MONEY_DESCRIPTION } from '../common/money.js';

export class CreateLeaseDto {
  @ApiProperty()
  @IsMongoId()
  propertyId: string;

  @ApiProperty()
  @IsMongoId()
  tenantId: string;

  @ApiProperty({ example: '2026-01-01' })
  @Type(() => Date)
  @IsDate()
  startDate: Date;

  @ApiProperty({ example: '2027-12-31' })
  @Type(() => Date)
  @IsDate()
  endDate: Date;

  @ApiProperty({ example: 2500000, description: MONEY_DESCRIPTION })
  @IsInt()
  @Min(1)
  monthlyRent: number;

  @ApiProperty({ example: 5, minimum: 1, maximum: 31 })
  @IsInt()
  @Min(1)
  @Max(31)
  dueDay: number;

  @ApiPropertyOptional({ example: 33.5, description: 'Yearly increase in percent, applied on each contract anniversary' })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(1000)
  annualIncreasePercent?: number;

  @ApiPropertyOptional({ example: 5000000, description: MONEY_DESCRIPTION })
  @IsOptional()
  @IsInt()
  @Min(0)
  deposit?: number;
}

export class TerminateLeaseDto {
  @ApiProperty({ example: '2026-09-30' })
  @Type(() => Date)
  @IsDate()
  terminationDate: Date;
}
