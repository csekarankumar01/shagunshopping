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
    if (has('limited') && this.config.nodeEnv !== 'test') this.limit(`${request.ip} ${request.path}`);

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

  private limit(key: string) {
    const now = Date.now();
    const entry = this.attempts.get(key);
    if (!entry || entry.resets < now) {
      if (this.attempts.size > 10_000) this.attempts.clear();
      this.attempts.set(key, { count: 1, resets: now + 15 * 60_000 });
    } else if (++entry.count > 30) {
      throw new HttpException('Too many attempts. Please try again in a few minutes.', 429);
    }
  }
}
