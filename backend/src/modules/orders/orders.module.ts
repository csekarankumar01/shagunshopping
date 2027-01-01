import { Module } from '@nestjs/common';
import { CartModule } from '../cart/cart.module.js';
import { InventoryModule } from '../inventory/inventory.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { PaymentsModule } from '../payments/payments.module.js';
import { OrdersController, OwnerOrdersController } from './orders.controller.js';
import { OrdersService } from './orders.service.js';
import { Sweeper } from './sweeper.js';

@Module({
  imports: [CartModule, InventoryModule, NotificationsModule, PaymentsModule],
  controllers: [OrdersController, OwnerOrdersController],
  providers: [OrdersService, Sweeper],
  exports: [OrdersService],
})
export class OrdersModule {}
