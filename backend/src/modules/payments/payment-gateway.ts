export const PAYMENT_GATEWAY = Symbol('PAYMENT_GATEWAY');

export interface PaymentGateway {
  readonly name: 'razorpay' | 'test';
  readonly keyId: string | null;
  createOrder(amount: number, receipt: string): Promise<string>;
  /** The captured payment for a gateway order, if there is one. */
  findPayment(gatewayOrderId: string): Promise<string | null>;
  refund(paymentId: string, amount: number): Promise<void>;
  verifyCheckout(gatewayOrderId: string, paymentId: string, signature: string): boolean;
  verifyWebhook(rawBody: Buffer, signature: string): boolean;
}
