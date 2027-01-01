import { Inject, Injectable, Logger } from '@nestjs/common';
import { and, asc, eq, isNull, lt, sql } from 'drizzle-orm';
import nodemailer from 'nodemailer';
import { APP_CONFIG } from '../../config/config.module.js';
import type { AppConfig } from '../../config/load-config.js';
import type { Database, Tx } from '../../database/database.js';
import { DATABASE } from '../../database/database.module.js';
import { outbox } from '../../database/schema/index.js';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    @Inject(DATABASE) private readonly database: Database,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  /** Queue inside the caller's transaction, so the email exists only if the change does. */
  async queue(tx: Tx, recipient: string, subject: string, body: string) {
    await tx.insert(outbox).values({ recipient, subject, body });
  }

  /** Whether any email is still to be tried. */
  async hasPending() {
    if (this.config.mail.transport === 'none') return false;
    const [mail] = await this.database.db.select({ id: outbox.id }).from(outbox)
      .where(and(isNull(outbox.sentAt), lt(outbox.attempts, 5))).limit(1);
    return !!mail;
  }

  async deliver() {
    if (this.config.mail.transport === 'none') return;
    await this.database.db.transaction(async (tx) => {
      const due = await tx.select().from(outbox)
        .where(and(
          isNull(outbox.sentAt), lt(outbox.attempts, 5),
          // Retries wait 1, 4, 9 and 16 minutes, so a short mail outage loses nothing.
          sql`${outbox.createdAt} + ${outbox.attempts} * ${outbox.attempts} * interval '1 minute' <= now()`,
        ))
        .orderBy(asc(outbox.id)).limit(10).for('update', { skipLocked: true });
      for (const mail of due) {
        try {
          await this.send(mail.recipient, mail.subject, mail.body);
          // The text can hold a sign-in code, so it is not kept once sent.
          await tx.update(outbox).set({ sentAt: new Date(), body: '' }).where(eq(outbox.id, mail.id));
        } catch (error) {
          this.logger.warn(`Email ${mail.id} failed: ${(error as Error).message}`);
          await tx.update(outbox).set({ attempts: sql`${outbox.attempts} + 1` }).where(eq(outbox.id, mail.id));
        }
      }
    });
  }

  private async send(to: string, subject: string, text: string) {
    const { mail } = this.config;
    if (mail.transport === 'resend') {
      const reply = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { authorization: `Bearer ${mail.resendApiKey}`, 'content-type': 'application/json' },
        body: JSON.stringify({ from: mail.from, to, subject, text }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!reply.ok) throw new Error(`Resend answered ${reply.status}`);
      return;
    }
    const smtp = nodemailer.createTransport({ host: mail.smtpHost, port: mail.smtpPort, connectionTimeout: 5000 });
    await smtp.sendMail({ from: mail.from, to, subject, text });
  }
}
