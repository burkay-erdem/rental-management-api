import { Controller, Get, ParseIntPipe, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiQuery, ApiTags } from '@nestjs/swagger';
import { CurrentUser, type AuthUser } from '../common/auth.decorators.js';
import { ReportsService } from './reports.service.js';

@ApiTags('reports')
@ApiBearerAuth()
@Controller('reports')
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Get('dashboard')
  dashboard(@CurrentUser() user: AuthUser) {
    return this.reports.dashboard(user.userId);
  }

  @Get('income-expense')
  @ApiQuery({ name: 'year', example: 2026 })
  @ApiQuery({ name: 'propertyId', required: false })
  incomeExpense(
    @CurrentUser() user: AuthUser,
    @Query('year', ParseIntPipe) year: number,
    @Query('propertyId') propertyId?: string,
  ) {
    return this.reports.incomeExpense(user.userId, year, propertyId);
  }
}
