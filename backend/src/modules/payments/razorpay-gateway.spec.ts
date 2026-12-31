import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { RazorpayGateway } from './razorpay-gateway.js';

const gateway = new RazorpayGateway({ keyId: 'rzp_test_x', keySecret: 'secret', webhookSecret: 'hook' });
const sign = (secret: string, text: string) => createHmac('sha256', secret).update(text).digest('hex');

describe('RazorpayGateway signatures', () => {
  it('accepts a genuine checkout signature only', () => {
    expect(gateway.verifyCheckout('order_1', 'pay_1', sign('secret', 'order_1|pay_1'))).toBe(true);
    expect(gateway.verifyCheckout('order_1', 'pay_2', sign('secret', 'order_1|pay_1'))).toBe(false);
  });
  it('accepts a genuine webhook body only', () => {
    expect(gateway.verifyWebhook(Buffer.from('{"a":1}'), sign('hook', '{"a":1}'))).toBe(true);
    expect(gateway.verifyWebhook(Buffer.from('{"a":2}'), sign('hook', '{"a":1}'))).toBe(false);
  });
});
