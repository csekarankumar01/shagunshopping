import type { AppConfig } from '../../config/load-config.js';

export const deliveryFee = (itemsTotal: number, config: AppConfig) =>
  itemsTotal === 0 || itemsTotal >= config.freeDeliveryAbove ? 0 : config.deliveryFee;
