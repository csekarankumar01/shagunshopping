import { Inject, Injectable, Logger, type OnApplicationBootstrap, type OnModuleDestroy } from '@nestjs/common';
import { APP_CONFIG } from '../../config/config.module.js';
import type { AppConfig } from '../../config/load-config.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { OrdersService } from './orders.service.js';

/** Background work: expire unpaid orders, send refunds and queued email. */
@Injectable()
export class Sweeper implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(Sweeper.name);
  private timer?: NodeJS.Timeout;
  private running: Promise<void> | null = null;

  constructor(
    private readonly orders: OrdersService,
    private readonly notifications: NotificationsService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  onApplicationBootstrap() {
    if (this.config.nodeEnv === 'test') return;
    this.timer = setInterval(() => {
      this.running ??= this.run()
        .catch((error: Error) => this.logger.error(error.message))
        .finally(() => (this.running = null));
    }, 3000);
  }

  async onModuleDestroy() {
    clearInterval(this.timer);
    await this.running;
  }

  async run() {
    await this.orders.expireDue();
    await this.orders.sendRefunds();
    await this.notifications.deliver();
  }
}
