import { Controller, Get } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { ApiTags } from '@nestjs/swagger';
import type { Connection } from 'mongoose';
import { Public } from './common/auth.decorators.js';

@ApiTags('health')
@Public()
@Controller('health')
export class HealthController {
  constructor(@InjectConnection() private readonly connection: Connection) {}

  @Get()
  check() {
    const mongo = this.connection.readyState === 1 ? 'up' : 'down';
    return { status: mongo === 'up' ? 'ok' : 'degraded', mongo, uptime: Math.round(process.uptime()) };
  }
}
