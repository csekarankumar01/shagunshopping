import { Controller, Get, Module, Post } from '@nestjs/common';
import { counterSaleSchema } from '@shagun/shared';
import { OwnerOnly } from '../../common/access.js';
import { ValidBody } from '../../common/zod.pipe.js';
import { CatalogModule } from '../catalog/catalog.module.js';
import { InventoryModule } from '../inventory/inventory.module.js';
import type { Line } from '../inventory/inventory.service.js';
import { CounterService } from './counter.service.js';

@OwnerOnly()
@Controller('owner/counter-sales')
export class CounterController {
  constructor(private readonly counter: CounterService) {}

  @Get()
  recent() {
    return this.counter.recent();
  }

  @Post()
  sell(@ValidBody(counterSaleSchema) body: { items: Line[]; paymentMode: 'cash' | 'upi' | 'card'; idempotencyKey: string }) {
    return this.counter.sell(body);
  }
}

@Module({ imports: [CatalogModule, InventoryModule], controllers: [CounterController], providers: [CounterService] })
export class CounterModule {}
