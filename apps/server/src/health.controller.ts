import { Controller, Get } from '@nestjs/common';
import { Public } from './modules/identity/index.js';
import { Database } from './modules/platform/index.js';

@Controller('health')
export class HealthController {
  constructor(private readonly db: Database) {}

  @Public()
  @Get()
  async check() {
    await this.db.client.$queryRaw`SELECT 1`;
    return { status: 'ok' };
  }
}
