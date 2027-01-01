import { Controller, Get, Inject, Module } from '@nestjs/common';
import { sql } from 'drizzle-orm';
import { OwnerOnly } from '../../common/access.js';
import type { Database } from '../../database/database.js';
import { DATABASE } from '../../database/database.module.js';

/** Reads only. */
@OwnerOnly()
@Controller('owner/dashboard')
export class DashboardController {
  constructor(@Inject(DATABASE) private readonly database: Database) {}

  @Get()
  async dashboard() {
    const { db } = this.database;
    const today = sql`(now() at time zone 'Asia/Kolkata')::date`;
    const day = sql`(created_at at time zone 'Asia/Kolkata')::date`;
    const sold = sql`status not in ('pending_payment', 'expired', 'cancelled', 'returned')`;
    const { rows: [totals] } = await db.execute<Record<string, number>>(sql`select
      (select count(*)::int from orders where status = 'placed') as "toPack",
      (select count(*)::int from orders where payment_status = 'refund_pending') as "refundsPending",
      (select coalesce(sum(total), 0)::int from orders where ${sold} and ${day} = ${today}) as "onlineToday",
      (select coalesce(sum(total), 0)::int from counter_sales where ${day} = ${today}) as "counterToday"`);
    const { rows: lowStock } = await db.execute(sql`
      select v.id as "variantId", p.name, v.label, s.on_hand - s.held as available
      from stock_levels s join variants v on v.id = s.variant_id join products p on p.id = v.product_id
      where v.active and p.active and s.on_hand - s.held <= 5 order by available, p.name limit 20`);
    const { rows: topSellers } = await db.execute(sql`
      select name, sum(qty)::int as units from (
        select i.name, i.qty from order_items i join orders o on o.id = i.order_id
          where o.created_at > now() - interval '30 days' and o.status not in ('pending_payment','expired','cancelled','returned')
        union all
        select i.name, i.qty from counter_sale_items i join counter_sales c on c.id = i.sale_id
          where c.created_at > now() - interval '30 days'
      ) x group by name order by units desc, name limit 5`);
    return { ...totals, lowStock, topSellers };
  }
}

@Module({ controllers: [DashboardController] })
export class ReportingModule {}
