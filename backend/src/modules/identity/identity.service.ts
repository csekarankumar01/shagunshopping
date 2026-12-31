import { BadRequestException, ForbiddenException, Inject, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import type { Address } from '@shagun/shared';
import { and, desc, eq, gt, lt, sql } from 'drizzle-orm';
import type { SessionUser } from '../../common/access.js';
import type { Database } from '../../database/database.js';
import { DATABASE } from '../../database/database.module.js';
import { addresses, sessions, users } from '../../database/schema/index.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { hashPassword, newCode, newToken, passwordMatches, sha256 } from './secrets.js';

export const SESSION_DAYS = 30;
const badCode = () => new BadRequestException('That code is wrong or has expired');

@Injectable()
export class IdentityService {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    private readonly notifications: NotificationsService,
  ) {}

  private get db() {
    return this.database.db;
  }

  private async find(email: string) {
    const [user] = await this.db.select().from(users).where(eq(users.email, email));
    return user;
  }

  private async sendCode(userId: string, email: string, purpose: string) {
    const code = newCode();
    await this.db.update(users)
      .set({ codeHash: sha256(code), codeExpiresAt: new Date(Date.now() + 10 * 60_000), codeAttempts: 0 })
      .where(eq(users.id, userId));
    await this.notifications.queue(this.db, email, `${purpose}: ${code}`, `Your code is ${code}. It works for 10 minutes.`);
  }

  async register({ name, email, password }: { name: string; email: string; password: string }) {
    const passwordHash = await hashPassword(password);
    const existing = await this.find(email);
    if (existing?.verifiedAt) {
      // Same reply as a new sign-up, so nobody can probe which emails have accounts.
      await this.notifications.queue(this.db, email, 'You already have an account',
        'Someone tried to sign up with your email. Sign in, or reset your password if you have forgotten it.');
      return;
    }
    const [user] = await this.db.insert(users).values({ name, email, passwordHash })
      // An unconfirmed account belongs to whoever can read the inbox, so the newest details win.
      .onConflictDoUpdate({ target: users.email, set: { name, passwordHash } })
      .returning();
    await this.sendCode(user!.id, email, 'Confirm your email');
  }

  private async useCode(email: string, code: string) {
    const user = await this.find(email);
    if (!user) throw badCode();
    // Counting the attempt and checking the limit in one statement stops parallel guessing.
    const [counted] = await this.db.update(users)
      .set({ codeAttempts: sql`${users.codeAttempts} + 1` })
      .where(and(eq(users.id, user.id), lt(users.codeAttempts, 5), gt(users.codeExpiresAt, new Date())))
      .returning();
    if (!counted || counted.codeHash !== sha256(code)) throw badCode();
    await this.db.update(users)
      .set({ codeHash: null, codeExpiresAt: null, verifiedAt: user.verifiedAt ?? new Date() })
      .where(eq(users.id, user.id));
    return user;
  }

  async verify(email: string, code: string) {
    return this.startSession((await this.useCode(email, code)).id);
  }

  async resend(email: string) {
    const user = await this.find(email);
    if (user && !user.verifiedAt) await this.sendCode(user.id, email, 'Confirm your email');
  }

  async login(email: string, password: string) {
    const user = await this.find(email);
    // Hash even for unknown emails so the reply time does not reveal them.
    const matches = user ? await passwordMatches(password, user.passwordHash) : !(await hashPassword(password));
    if (!user || !matches) throw new UnauthorizedException('Wrong email or password');
    if (!user.verifiedAt) {
      await this.sendCode(user.id, email, 'Confirm your email');
      throw new ForbiddenException('Confirm your email first. We have sent you a new code.');
    }
    return this.startSession(user.id);
  }

  async forgot(email: string) {
    const user = await this.find(email);
    if (user) await this.sendCode(user.id, email, 'Reset your password');
  }

  async reset(email: string, code: string, password: string) {
    const user = await this.useCode(email, code);
    await this.db.update(users).set({ passwordHash: await hashPassword(password) }).where(eq(users.id, user.id));
    await this.db.delete(sessions).where(eq(sessions.userId, user.id));
  }

  private async startSession(userId: string) {
    const token = newToken();
    await this.db.insert(sessions).values({
      tokenHash: sha256(token), userId, expiresAt: new Date(Date.now() + SESSION_DAYS * 86_400_000),
    });
    return { token, user: (await this.sessionUser(token))! };
  }

  async sessionUser(token: string): Promise<SessionUser | null> {
    const [row] = await this.db
      .select({ id: users.id, email: users.email, name: users.name, role: users.role })
      .from(sessions).innerJoin(users, eq(users.id, sessions.userId))
      .where(and(eq(sessions.tokenHash, sha256(token)), gt(sessions.expiresAt, new Date())));
    return row ?? null;
  }

  async logout(token: string) {
    await this.db.delete(sessions).where(eq(sessions.tokenHash, sha256(token)));
  }

  listAddresses(userId: string) {
    return this.db.select().from(addresses).where(eq(addresses.userId, userId)).orderBy(desc(addresses.createdAt));
  }

  async addAddress(userId: string, address: Address) {
    const [row] = await this.db.insert(addresses).values({ ...address, userId }).returning();
    return row;
  }

  async removeAddress(userId: string, id: string) {
    const removed = await this.db.delete(addresses)
      .where(and(eq(addresses.id, id), eq(addresses.userId, userId))).returning();
    if (!removed.length) throw new NotFoundException('Address not found');
  }
}
