import { randomUUID } from 'node:crypto';
import type { PaymentGateway } from './payment-gateway.js';

/** Stands in for Razorpay when no keys are set. Settings refuse to start production without keys. */
export class TestGateway implements PaymentGateway {
  readonly name = 'test';
  readonly keyId = null;
  async createOrder() {
    return `test_order_${randomUUID()}`;
  }
  async findPayment() {
    return null;
  }
  async refund() {}
  verifyCheckout() {
    return false;
  }
  verifyWebhook() {
    return false;
  }
}
