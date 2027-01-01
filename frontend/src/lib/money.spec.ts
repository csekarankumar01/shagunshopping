import { describe, expect, it } from 'vitest';
import { discount, rupees } from './money';

describe('money', () => {
  it('shows paise as rupees with Indian grouping', () => expect(rupees(12500000)).toBe('₹1,25,000'));
  it('works out the percentage saved on MRP', () => expect(discount(40000, 50000)).toBe(20));
  it('shows no saving when the price is the MRP', () => expect(discount(500, 500)).toBe(0));
});
