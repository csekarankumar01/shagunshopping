import { Controller, Get, HttpCode, Post, Put } from '@nestjs/common';
import { cartMergeSchema, cartSetSchema } from '@shagun/shared';
import { CurrentUser, Public, type SessionUser } from '../../common/access.js';
import { ValidBody } from '../../common/zod.pipe.js';
import type { Line } from '../inventory/inventory.service.js';
import { CartService } from './cart.service.js';

@Controller('cart')
export class CartController {
  constructor(private readonly cart: CartService) {}

  @Get()
  get(@CurrentUser() user: SessionUser) {
    return this.cart.get(user.id);
  }

  @Put()
  set(@CurrentUser() user: SessionUser, @ValidBody(cartSetSchema) body: Line) {
    return this.cart.set(user.id, body.variantId, body.qty);
  }

  @Post('merge') @HttpCode(200)
  merge(@CurrentUser() user: SessionUser, @ValidBody(cartMergeSchema) body: { items: Line[] }) {
    return this.cart.merge(user.id, body.items);
  }

  @Public() @Post('preview') @HttpCode(200)
  preview(@ValidBody(cartMergeSchema) body: { items: Line[] }) {
    return this.cart.view(body.items);
  }
}
