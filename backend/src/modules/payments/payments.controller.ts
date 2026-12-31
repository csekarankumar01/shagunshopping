import {
  BadRequestException, Controller, Headers, HttpCode, Inject, NotFoundException, Param, ParseUUIDPipe, Post,
  Req, type RawBodyRequest,
} from '@nestjs/common';
import type { Request } from 'express';
import { z } from 'zod';
import { CurrentUser, Public, type SessionUser } from '../../common/access.js';
import { ValidBody } from '../../common/zod.pipe.js';
import { APP_CONFIG } from '../../config/config.module.js';
import type { AppConfig } from '../../config/load-config.js';
import { OrdersService } from '../orders/orders.service.js';
import { PAYMENT_GATEWAY, type PaymentGateway } from './payment-gateway.js';

const verifySchema = z.object({ orderId: z.uuid(), gatewayPaymentId: z.string().max(80), signature: z.string().max(200) });

@Controller('payments')
export class PaymentsController {
  constructor(
    private readonly orders: OrdersService,
    @Inject(PAYMENT_GATEWAY) private readonly gateway: PaymentGateway,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  @Post('verify')
  async verify(
    @CurrentUser() user: SessionUser,
    @ValidBody(verifySchema) body: { orderId: string; gatewayPaymentId: string; signature: string },
  ) {
    const order = await this.orders.get(user, body.orderId);
    const gatewayOrderId = order.payment?.gatewayOrderId;
    if (gatewayOrderId) {
      if (!this.gateway.verifyCheckout(gatewayOrderId, body.gatewayPaymentId, body.signature)) {
        throw new BadRequestException('Payment could not be verified');
      }
      await this.orders.markPaid(order.id, body.gatewayPaymentId);
    }
    return this.orders.get(user, body.orderId);
  }

  @Public() @Post('webhook') @HttpCode(200)
  async webhook(@Req() request: RawBodyRequest<Request>, @Headers('x-razorpay-signature') signature = '') {
    if (!request.rawBody || !this.gateway.verifyWebhook(request.rawBody, signature)) {
      throw new BadRequestException('Invalid signature');
    }
    const event = JSON.parse(request.rawBody.toString()) as {
      event?: string; payload?: { payment?: { entity?: { id: string; order_id?: string } } };
    };
    const payment = event.payload?.payment?.entity;
    if (event.event === 'payment.captured' && payment?.order_id) {
      const id = await this.orders.orderIdFor(payment.order_id);
      if (id) await this.orders.markPaid(id, payment.id);
    }
    return {};
  }

  /** The built-in test payment page. It does not exist once Razorpay keys are set. */
  @Post('test/:orderId')
  async test(
    @CurrentUser() user: SessionUser,
    @Param('orderId', ParseUUIDPipe) orderId: string,
    @ValidBody(z.object({ outcome: z.enum(['success', 'failure']) })) body: { outcome: 'success' | 'failure' },
  ) {
    if (this.gateway.name !== 'test' || this.config.nodeEnv === 'production') throw new NotFoundException();
    await this.orders.get(user, orderId);
    if (body.outcome === 'success') await this.orders.markPaid(orderId, `test_pay_${orderId}`);
    else await this.orders.fail(orderId);
    return this.orders.get(user, orderId);
  }
}
