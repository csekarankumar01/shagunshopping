import type { Health } from '@shagun/shared';
import { Controller, Get, Inject, Res } from '@nestjs/common';
import type { Response } from 'express';
import { Public } from '../../common/access.js';
import type { Database } from '../../database/database.js';
import { DATABASE } from '../../database/database.module.js';

@Controller('health')
export class HealthController {
  constructor(@Inject(DATABASE) private readonly database: Database) {}

  /** For the host and the keep-awake job, which ask often: the database is left to rest. */
  @Public()
  @Get('live')
  live() {
    return { status: 'ok' };
  }

  @Public()
  @Get()
  async check(@Res({ passthrough: true }) response: Response): Promise<Health> {
    if (await this.database.ping()) return { status: 'ok', database: 'up' };
    response.status(503);
    return { status: 'error', database: 'down' };
  }
}
