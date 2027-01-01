import { describe, expect, it } from 'vitest';
import { deliveryProgress } from './delivery-progress';

const rules = { freeFrom: 119900, freeFromCod: 149900 };

describe('deliveryProgress', () => {
  it('starts empty and says how much more is needed', () => {
    const progress = deliveryProgress(0, rules);
    expect(progress.percent).toBe(0);
    expect(progress.goals.map((g) => g.reached)).toEqual([false, false]);
    expect(progress.message).toBe('Add ₹1,199 more for free delivery when you pay online');
  });

  it('unlocks free delivery for online payment at exactly the limit, before cash on delivery', () => {
    expect(deliveryProgress(119899, rules).goals[0]!.reached).toBe(false);
    const progress = deliveryProgress(119900, rules);
    expect(progress.goals.map((g) => g.reached)).toEqual([true, false]);
    expect(progress.message).toBe('Free delivery unlocked when you pay online. Add ₹300 more for free cash on delivery');
  });

  it('is complete once cash on delivery is free too, and never passes 100%', () => {
    expect(deliveryProgress(149900, rules)).toMatchObject({ percent: 100, message: 'Free delivery unlocked' });
    expect(deliveryProgress(999900, rules).percent).toBe(100);
  });

  it('places each goal along the bar', () => {
    const [online, cod] = deliveryProgress(50000, rules).goals;
    expect(online!.position).toBeCloseTo(79.99, 1);
    expect(cod!.position).toBe(100);
  });

  it('is complete, not broken, when the shop always delivers free', () => {
    expect(deliveryProgress(0, { freeFrom: 0, freeFromCod: 0 })).toMatchObject({ percent: 100, message: 'Free delivery unlocked' });
  });
});
