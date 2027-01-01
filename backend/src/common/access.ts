import { createParamDecorator, SetMetadata, type ExecutionContext } from '@nestjs/common';

export type SessionUser = { id: string; email: string; name: string; role: 'customer' | 'owner' };

/** Every endpoint needs a signed-in user unless marked otherwise. */
export const Public = () => SetMetadata('public', true);
export const OwnerOnly = () => SetMetadata('owner', true);
export const RateLimited = () => SetMetadata('limited', true);

export const CurrentUser = createParamDecorator(
  (_: unknown, context: ExecutionContext) => context.switchToHttp().getRequest().user as SessionUser,
);
