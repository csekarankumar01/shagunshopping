import { createHmac, timingSafeEqual } from 'node:crypto';
import type { PaymentGateway } from './payment-gateway.js';

type Keys = { keyId: string; keySecret: string; webhookSecret?: string };

const signed = (secret: string, data: string | Buffer, signature: string) => {
  const expected = Buffer.from(createHmac('sha256', secret).update(data).digest('hex'));
  const actual = Buffer.from(signature);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
};

export class RazorpayGateway implements PaymentGateway {
  readonly name = 'razorpay';
  readonly keyId: string;

  constructor(private readonly keys: Keys) {
    this.keyId = keys.keyId;
  }

  private async call<T>(path: string, body?: object): Promise<T> {
    const reply = await fetch(`https://api.razorpay.com/v1${path}`, {
      method: body ? 'POST' : 'GET',
      headers: {
        authorization: `Basic ${Buffer.from(`${this.keys.keyId}:${this.keys.keySecret}`).toString('base64')}`,
        'content-type': 'application/json',
      },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(10_000),
    });
    if (!reply.ok) throw new Error(`Razorpay answered ${reply.status}`);
    return (await reply.json()) as T;
  }

  async createOrder(amount: number, receipt: string) {
    return (await this.call<{ id: string }>('/orders', { amount, currency: 'INR', receipt })).id;
  }

  async findPayment(gatewayOrderId: string) {
    const { items } = await this.call<{ items: { id: string; status: string }[] }>(`/orders/${gatewayOrderId}/payments`);
    return items.find((p) => p.status === 'captured')?.id ?? null;
  }

  async refund(paymentId: string, amount: number) {
    // A refund can succeed and its reply be lost, so look before refunding again.
    const payment = await this.call<{ amount_refunded?: number }>(`/payments/${paymentId}`);
    if ((payment.amount_refunded ?? 0) >= amount) return;
    await this.call(`/payments/${paymentId}/refund`, { amount });
  }

  verifyCheckout(gatewayOrderId: string, paymentId: string, signature: string) {
    return signed(this.keys.keySecret, `${gatewayOrderId}|${paymentId}`, signature);
  }

  verifyWebhook(rawBody: Buffer, signature: string) {
    return !!this.keys.webhookSecret && signed(this.keys.webhookSecret, rawBody, signature);
  }
}
