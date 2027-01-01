import { BadRequestException, ForbiddenException, Inject, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import type { Address } from '@shagun/shared';
import { and, desc, eq, gt, isNull, lt, sql } from 'drizzle-orm';
import type { SessionUser } from '../../common/access.js';
import type { Database } from '../../database/database.js';
import { DATABASE } from '../../database/database.module.js';
import { addresses, sessions, users } from '../../database/schema/index.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { hashPassword, newCode, newToken, passwordMatches, sha256 } from './secrets.js';

export const SESSION_DAYS = 30;
const badCode = () => new BadRequestException('That code is wrong or has expired');
/** A code is good only for what it was sent for. */
type Purpose = 'verify' | 'reset';
const subjects: Record<Purpose, string> = { verify: 'Confirm your email', reset: 'Reset your password' };
const codeHash = (purpose: Purpose, code: string) => sha256(`${purpose}:${code}`);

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

  private async sendCode(userId: string, email: string, purpose: Purpose) {
    const code = newCode();
    await this.db.update(users)
      .set({ codeHash: codeHash(purpose, code), codeExpiresAt: new Date(Date.now() + 10 * 60_000), codeAttempts: 0 })
      .where(eq(users.id, userId));
    await this.notifications.queue(this.db, email, `${subjects[purpose]}: ${code}`, `Your code is ${code}. It works for 10 minutes.`);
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
      .onConflictDoUpdate({ target: users.email, set: { name, passwordHash }, setWhere: isNull(users.verifiedAt) })
      .returning();
    // No row means the account was confirmed a moment ago.
    if (user) await this.sendCode(user.id, email, 'verify');
  }

  /** Counts the attempt and returns the account if the code is right for this purpose. */
  private async checkCode(email: string, code: string, purpose: Purpose) {
    const user = await this.find(email);
    if (!user) throw badCode();
    // Counting the attempt and checking the limit in one statement stops parallel guessing.
    const [counted] = await this.db.update(users)
      .set({ codeAttempts: sql`${users.codeAttempts} + 1` })
      .where(and(eq(users.id, user.id), lt(users.codeAttempts, 5), gt(users.codeExpiresAt, new Date())))
      .returning();
    if (!counted || counted.codeHash !== codeHash(purpose, code)) throw badCode();
    return counted;
  }

  /** Spends the code, unless the account changed since it was checked. */
  private async spendCode(user: typeof users.$inferSelect, change: { passwordHash?: string } = {}) {
    const spent = await this.db.update(users)
      .set({ ...change, codeHash: null, codeExpiresAt: null, verifiedAt: user.verifiedAt ?? new Date() })
      .where(and(eq(users.id, user.id), eq(users.codeHash, user.codeHash!), eq(users.passwordHash, user.passwordHash)))
      .returning();
    if (!spent.length) throw badCode();
  }

  async verify(email: string, code: string, password: string) {
    const user = await this.checkCode(email, code, 'verify');
    // Someone else may have signed up with this email since, and chosen their own password.
    if (!(await passwordMatches(password, user.passwordHash))) {
      throw new BadRequestException('The password does not match this code. Sign up again to get a new one.');
    }
    await this.spendCode(user);
    return this.startSession(user.id);
  }

  async resend(email: string) {
    const user = await this.find(email);
    if (user && !user.verifiedAt) await this.sendCode(user.id, email, 'verify');
  }

  async login(email: string, password: string) {
    const user = await this.find(email);
    // Hash even for unknown emails so the reply time does not reveal them.
    const matches = user ? await passwordMatches(password, user.passwordHash) : !(await hashPassword(password));
    if (!user || !matches) throw new UnauthorizedException('Wrong email or password');
    if (!user.verifiedAt) {
      await this.sendCode(user.id, email, 'verify');
      throw new ForbiddenException('Confirm your email first. We have sent you a new code.');
    }
    return this.startSession(user.id);
  }

  async forgot(email: string) {
    const user = await this.find(email);
    if (user) await this.sendCode(user.id, email, 'reset');
  }

  async reset(email: string, code: string, password: string) {
    const user = await this.checkCode(email, code, 'reset');
    await this.spendCode(user, { passwordHash: await hashPassword(password) });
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
