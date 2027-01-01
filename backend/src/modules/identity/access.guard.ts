import {
  type CanActivate, type ExecutionContext, ForbiddenException, HttpException, Inject, Injectable, UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import type { SessionUser } from '../../common/access.js';
import { APP_CONFIG } from '../../config/config.module.js';
import type { AppConfig } from '../../config/load-config.js';
import { IdentityService } from './identity.service.js';

export const sessionToken = (request: Request) => /(?:^|;\s*)sid=([\w-]+)/.exec(request.headers.cookie ?? '')?.[1];

const PRIVATE = /^(::1|f[cd]|(::ffff:)?(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.))/;

@Injectable()
export class AccessGuard implements CanActivate {
  private readonly attempts = new Map<string, { count: number; resets: number }>();

  constructor(
    private readonly reflector: Reflector,
    private readonly identity: IdentityService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<Request & { user?: SessionUser | null }>();
    const has = (key: string) => this.reflector.getAllAndOverride<boolean>(key, [context.getHandler(), context.getClass()]);

    // Cookies are sent automatically, so changes must come from our own website.
    const origin = request.headers.origin;
    if (origin && !['GET', 'HEAD', 'OPTIONS'].includes(request.method) && !this.ownOrigin(origin)) {
      throw new ForbiddenException('Request from another website refused');
    }
    if (has('limited') && this.config.rateLimit) this.countAttempt(context.getHandler().name, request);

    const token = sessionToken(request);
    request.user = token ? await this.identity.sessionUser(token) : null;
    if (has('public')) return true;
    if (!request.user) throw new UnauthorizedException('Please sign in');
    if (has('owner') && request.user.role !== 'owner') throw new ForbiddenException('Only the owner can do that');
    return true;
  }

  private ownOrigin(origin: string) {
    if (origin === this.config.frontendOrigin) return true;
    return this.config.nodeEnv !== 'production' && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin);
  }

  /** Keyed by the handler, not the typed address. */
  private countAttempt(action: string, request: Request) {
    const email = String((request.body as { email?: unknown } | undefined)?.email ?? '').trim().toLowerCase().slice(0, 254);
    const ip = request.ip ?? '';
    const limits: [key: string, most: number, minutes?: number, refusal?: string][] = [
      // Holds when client addresses are faked or unknown.
      [`${action} everyone`, 300],
    ];
    // Each resend is a real email to someone, so it has its own, tighter allowance.
    if (email && action === 'resend') {
      limits.push([`resend email ${email}`, 3, 60, 'You can ask for 3 codes an hour. Please try again later.']);
    } else if (email) limits.push([`${action} email ${email}`, 10]);
    // A private address is the website or the host forwarding, not a visitor: all visitors would share one allowance.
    if (ip && !PRIVATE.test(ip)) limits.push([`${action} ip ${ip}`, 30]);

    const now = Date.now();
    const current = (key: string) => {
      const entry = this.attempts.get(key);
      return entry && entry.resets >= now ? entry : undefined;
    };
    // Refused requests are not counted, so they cannot use up the shared allowance or grow the list.
    const full = limits.find(([key, most]) => (current(key)?.count ?? 0) >= most);
    if (full) throw new HttpException(full[3] ?? 'Too many attempts. Please try again in a few minutes.', 429);
    if (this.attempts.size > 5_000) {
      for (const [key, entry] of this.attempts) if (entry.resets < now) this.attempts.delete(key);
    }
    for (const [key, , minutes = 15] of limits) {
      const entry = current(key);
      if (entry) entry.count++;
      else this.attempts.set(key, { count: 1, resets: now + minutes * 60_000 });
    }
  }
}
