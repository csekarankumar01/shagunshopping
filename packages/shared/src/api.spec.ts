import { describe, expect, it } from 'vitest';
import { addressSchema, registerSchema } from './api.js';

describe('registerSchema', () => {
  it('lowercases and trims the email', () =>
    expect(registerSchema.parse({ name: 'Asha', email: ' Asha@Example.COM ', password: 'longenough' }).email).toBe(
      'asha@example.com',
    ));
  it('refuses a short password', () =>
    expect(registerSchema.safeParse({ name: 'Asha', email: 'a@b.co', password: 'short' }).success).toBe(false));
});

describe('addressSchema', () => {
  const good = { fullName: 'Asha', phone: '9876543210', line1: '1 Abu Lane', city: 'Meerut', state: 'UP', pincode: '250001' };
  it('accepts an Indian address', () => expect(addressSchema.safeParse(good).success).toBe(true));
  it('refuses a bad PIN code', () => expect(addressSchema.safeParse({ ...good, pincode: '25' }).success).toBe(false));
});
