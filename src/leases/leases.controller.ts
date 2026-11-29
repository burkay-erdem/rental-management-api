import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiQuery, ApiTags } from '@nestjs/swagger';
import { CurrentUser, type AuthUser } from '../common/auth.decorators.js';
import { ParseObjectIdPipe } from '../common/parse-object-id.pipe.js';
import { CreateLeaseDto, TerminateLeaseDto } from './lease.dto.js';
import { LEASE_STATUSES } from './lease.schema.js';
import { LeasesService } from './leases.service.js';

@ApiTags('leases')
@ApiBearerAuth()
@Controller('leases')
export class LeasesController {
  constructor(private readonly leases: LeasesService) {}

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateLeaseDto) {
    return this.leases.create(user.userId, dto);
  }

  @Get()
  @ApiQuery({ name: 'status', required: false, enum: LEASE_STATUSES })
  @ApiQuery({ name: 'propertyId', required: false })
  findAll(@CurrentUser() user: AuthUser, @Query('status') status?: string, @Query('propertyId') propertyId?: string) {
    return this.leases.findAll(user.userId, { status, propertyId });
  }

  @Get(':id')
  findOne(@CurrentUser() user: AuthUser, @Param('id', ParseObjectIdPipe) id: string) {
    return this.leases.findOne(user.userId, id);
  }

  @Post(':id/terminate')
  terminate(@CurrentUser() user: AuthUser, @Param('id', ParseObjectIdPipe) id: string, @Body() dto: TerminateLeaseDto) {
    return this.leases.terminate(user.userId, id, dto.terminationDate);
  }
}
