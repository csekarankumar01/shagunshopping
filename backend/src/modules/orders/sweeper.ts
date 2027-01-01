import { Inject, Injectable, Logger, type OnApplicationBootstrap, type OnModuleDestroy } from '@nestjs/common';
import { APP_CONFIG } from '../../config/config.module.js';
import type { AppConfig } from '../../config/load-config.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { OrdersService } from './orders.service.js';

const SOON = 3000;
const BUSY = 40 * 60_000;
const STUCK = 15 * 60_000;
const IDLE = 60 * 60_000;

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

  // A free database rests after five quiet minutes, so this looks often only while something waits.
  private stopped = true;
  private dueAt = Infinity;
  private changedAt = 0;

  onApplicationBootstrap() {
    if (this.config.nodeEnv === 'test') return;
    this.stopped = false;
    this.changedAt = Date.now();
    this.schedule(SOON);
  }

  async onModuleDestroy() {
    this.stopped = true;
    clearTimeout(this.timer);
    await this.running;
  }

  /** Something may have changed: look again shortly. */
  nudge() {
    this.changedAt = Date.now();
    this.schedule(SOON);
  }

  async run() {
    await this.orders.expireDue();
    await this.orders.sendRefunds();
    await this.notifications.deliver();
  }

  /** Only ever brings the next look closer. */
  private schedule(delay: number) {
    const at = Date.now() + delay;
    if (this.stopped || this.dueAt <= at) return;
    clearTimeout(this.timer);
    this.dueAt = at;
    this.timer = setTimeout(() => this.tick(), delay);
  }

  private tick() {
    this.dueAt = Infinity;
    if (this.running) return this.schedule(SOON);
    this.running = this.run()
      .then(() => this.nextDelay())
      .catch((error: Error) => {
        this.logger.error(error.message);
        return this.delayWhilePending();
      })
      .then((delay) => this.schedule(delay))
      .finally(() => (this.running = null));
  }

  private async nextDelay() {
    const pending = (await this.orders.hasPending()) || (await this.notifications.hasPending());
    return pending ? this.delayWhilePending() : IDLE;
  }

  // Work still stuck long after anything happened, such as a refund the gateway refuses, must not keep polling.
  private delayWhilePending() {
    return Date.now() - this.changedAt < BUSY ? SOON : STUCK;
  }
}
