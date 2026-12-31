import { Controller, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ORDER_STATUSES, orderSchema, statusChangeSchema, type Address, type OrderStatus } from '@shagun/shared';
import { z } from 'zod';
import { CurrentUser, OwnerOnly, type SessionUser } from '../../common/access.js';
import { ValidBody, ValidQuery } from '../../common/zod.pipe.js';
import { OrdersService } from './orders.service.js';

@Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Post()
  create(
    @CurrentUser() user: SessionUser,
    @ValidBody(orderSchema) body: { address: Address; paymentMethod: 'online' | 'cod'; idempotencyKey: string },
  ) {
    return this.orders.create(user, body);
  }

  @Get()
  mine(@CurrentUser() user: SessionUser) {
    return this.orders.mine(user.id);
  }

  @Get(':id')
  one(@CurrentUser() user: SessionUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.orders.get(user, id);
  }

  @Post(':id/cancel')
  async cancel(@CurrentUser() user: SessionUser, @Param('id', ParseUUIDPipe) id: string) {
    await this.orders.cancel(id, user.id);
    return {};
  }

  @Post(':id/reorder')
  reorder(@CurrentUser() user: SessionUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.orders.reorder(user, id);
  }
}

@OwnerOnly()
@Controller('owner/orders')
export class OwnerOrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Get()
  list(@ValidQuery(z.object({ status: z.enum(ORDER_STATUSES).optional() })) query: { status?: OrderStatus }) {
    return this.orders.all(query.status);
  }

  @Post(':id/status')
  async status(
    @Param('id', ParseUUIDPipe) id: string,
    @ValidBody(statusChangeSchema) body: { status: OrderStatus; trackingUrl?: string },
  ) {
    await this.orders.advance(id, body.status, body.trackingUrl);
    return {};
  }
}
