import { Controller, Delete, Get, HttpCode, Inject, Param, ParseUUIDPipe, Post, Req, Res } from '@nestjs/common';
import {
  addressSchema, emailSchema, loginSchema, registerSchema, resetSchema, verifySchema, type Address,
} from '@shagun/shared';
import type { Request, Response } from 'express';
import { CurrentUser, Public, RateLimited, type SessionUser } from '../../common/access.js';
import { ValidBody } from '../../common/zod.pipe.js';
import { APP_CONFIG } from '../../config/config.module.js';
import type { AppConfig } from '../../config/load-config.js';
import { sessionToken } from './access.guard.js';
import { IdentityService, SESSION_DAYS } from './identity.service.js';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly identity: IdentityService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  private signIn(response: Response, { token, user }: { token: string; user: SessionUser }) {
    response.cookie('sid', token, {
      httpOnly: true, sameSite: 'lax', secure: this.config.nodeEnv === 'production',
      maxAge: SESSION_DAYS * 86_400_000, path: '/',
    });
    return { user };
  }

  @Public() @RateLimited() @Post('register')
  async register(@ValidBody(registerSchema) body: { name: string; email: string; password: string }) {
    await this.identity.register(body);
    return { message: 'Check your email for a code' };
  }

  @Public() @RateLimited() @Post('verify') @HttpCode(200)
  async verify(@ValidBody(verifySchema) body: { email: string; code: string; password: string }, @Res({ passthrough: true }) res: Response) {
    return this.signIn(res, await this.identity.verify(body.email, body.code, body.password));
  }

  @Public() @RateLimited() @Post('resend') @HttpCode(200)
  async resend(@ValidBody(emailSchema) body: { email: string }) {
    await this.identity.resend(body.email);
    return { message: 'If that account needs a code, one is on its way' };
  }

  @Public() @RateLimited() @Post('login') @HttpCode(200)
  async login(@ValidBody(loginSchema) body: { email: string; password: string }, @Res({ passthrough: true }) res: Response) {
    return this.signIn(res, await this.identity.login(body.email, body.password));
  }

  @Public() @RateLimited() @Post('forgot') @HttpCode(200)
  async forgot(@ValidBody(emailSchema) body: { email: string }) {
    await this.identity.forgot(body.email);
    return { message: 'If that account exists, a code is on its way' };
  }

  @Public() @RateLimited() @Post('reset') @HttpCode(200)
  async reset(@ValidBody(resetSchema) body: { email: string; code: string; password: string }) {
    await this.identity.reset(body.email, body.code, body.password);
    return { message: 'Password changed. Please sign in.' };
  }

  @Public() @Post('logout') @HttpCode(200)
  async logout(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    const token = sessionToken(request);
    if (token) await this.identity.logout(token);
    response.clearCookie('sid', { path: '/' });
    return {};
  }

  @Public() @Get('me')
  me(@CurrentUser() user: SessionUser | null) {
    return { user };
  }
}

@Controller('addresses')
export class AddressController {
  constructor(private readonly identity: IdentityService) {}

  @Get()
  list(@CurrentUser() user: SessionUser) {
    return this.identity.listAddresses(user.id);
  }

  @Post()
  add(@CurrentUser() user: SessionUser, @ValidBody(addressSchema) body: Address) {
    return this.identity.addAddress(user.id, body);
  }

  @Delete(':id')
  async remove(@CurrentUser() user: SessionUser, @Param('id', ParseUUIDPipe) id: string) {
    await this.identity.removeAddress(user.id, id);
    return {};
  }
}
