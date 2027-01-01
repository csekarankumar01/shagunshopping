import { Module } from '@nestjs/common';
import { OrdersModule } from '../orders/orders.module.js';
import { PaymentsController } from './payments.controller.js';
import { PaymentsModule } from './payments.module.js';

/** Endpoints that turn payment news into order changes. */
@Module({ imports: [OrdersModule, PaymentsModule], controllers: [PaymentsController] })
export class PaymentCallbacksModule {}
