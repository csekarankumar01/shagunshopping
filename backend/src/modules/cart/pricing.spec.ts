import { describe, expect, it } from 'vitest';
import { deliveryFee } from './pricing.js';

const config = { deliveryFee: 4900, freeDeliveryAbove: 119900, freeDeliveryAboveCod: 149900 };

describe('deliveryFee', () => {
  it('is free from 1199 rupees when paid online', () => {
    expect(deliveryFee(119900, 'online', config)).toBe(0);
    expect(deliveryFee(119800, 'online', config)).toBe(4900);
  });
  it('is free only from 1499 rupees on cash on delivery', () => {
    expect(deliveryFee(149800, 'cod', config)).toBe(4900);
    expect(deliveryFee(149900, 'cod', config)).toBe(0);
  });
  it('charges nothing for an empty cart', () => expect(deliveryFee(0, 'cod', config)).toBe(0));
});
