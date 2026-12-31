import type { AppConfig } from '../../config/load-config.js';

type Rules = Pick<AppConfig, 'deliveryFee' | 'freeDeliveryAbove' | 'freeDeliveryAboveCod'>;

/** Cash on delivery costs the shop more, so it needs a larger order to ship free. */
export function deliveryFee(itemsTotal: number, method: 'online' | 'cod', rules: Rules) {
  const freeFrom = method === 'cod' ? rules.freeDeliveryAboveCod : rules.freeDeliveryAbove;
  return itemsTotal === 0 || itemsTotal >= freeFrom ? 0 : rules.deliveryFee;
}
