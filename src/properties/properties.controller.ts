import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiQuery, ApiTags } from '@nestjs/swagger';
import { CurrentUser, type AuthUser } from '../common/auth.decorators.js';
import { ParseObjectIdPipe } from '../common/parse-object-id.pipe.js';
import { CreatePropertyDto, UpdatePropertyDto } from './property.dto.js';
import { PropertiesService } from './properties.service.js';

@ApiTags('properties')
@ApiBearerAuth()
@Controller('properties')
export class PropertiesController {
  constructor(private readonly properties: PropertiesService) {}

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreatePropertyDto) {
    return this.properties.create(user.userId, dto);
  }

  @Get()
  @ApiQuery({ name: 'city', required: false })
  @ApiQuery({ name: 'includeArchived', required: false, type: Boolean })
  findAll(@CurrentUser() user: AuthUser, @Query('city') city?: string, @Query('includeArchived') includeArchived?: string) {
    return this.properties.findAll(user.userId, { city, includeArchived: includeArchived === 'true' });
  }

  @Get(':id')
  findOne(@CurrentUser() user: AuthUser, @Param('id', ParseObjectIdPipe) id: string) {
    return this.properties.findOne(user.userId, id);
  }

  @Patch(':id')
  update(@CurrentUser() user: AuthUser, @Param('id', ParseObjectIdPipe) id: string, @Body() dto: UpdatePropertyDto) {
    return this.properties.update(user.userId, id, dto);
  }
}
