import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { AccessGuard } from './access.guard.js';
import { AddressController, AuthController } from './identity.controller.js';
import { IdentityService } from './identity.service.js';

@Module({
  imports: [NotificationsModule],
  controllers: [AuthController, AddressController],
  providers: [IdentityService, { provide: APP_GUARD, useClass: AccessGuard }],
})
export class IdentityModule {}
