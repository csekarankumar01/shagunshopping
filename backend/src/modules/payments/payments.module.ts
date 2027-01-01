import { Module } from '@nestjs/common';
import { APP_CONFIG } from '../../config/config.module.js';
import type { AppConfig } from '../../config/load-config.js';
import { PAYMENT_GATEWAY } from './payment-gateway.js';
import { RazorpayGateway } from './razorpay-gateway.js';
import { TestGateway } from './test-gateway.js';

@Module({
  providers: [{
    provide: PAYMENT_GATEWAY,
    inject: [APP_CONFIG],
    useFactory: (c: AppConfig) => (c.razorpay ? new RazorpayGateway(c.razorpay) : new TestGateway()),
  }],
  exports: [PAYMENT_GATEWAY],
})
export class PaymentsModule {}
