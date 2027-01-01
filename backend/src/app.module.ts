import { Module } from '@nestjs/common';
import { LoggerModule } from 'nestjs-pino';
import { requestId } from './common/request-id.js';
import { APP_CONFIG, ConfigModule } from './config/config.module.js';
import type { AppConfig } from './config/load-config.js';
import { DatabaseModule } from './database/database.module.js';
import { CartModule } from './modules/cart/cart.module.js';
import { CatalogModule } from './modules/catalog/catalog.module.js';
import { CounterModule } from './modules/counter/counter.module.js';
import { HealthModule } from './modules/health/health.module.js';
import { IdentityModule } from './modules/identity/identity.module.js';
import { OrdersModule } from './modules/orders/orders.module.js';
import { PaymentCallbacksModule } from './modules/payments/payment-callbacks.module.js';
import { ReportingModule } from './modules/reporting/reporting.module.js';

@Module({
  imports: [
    ConfigModule,
    LoggerModule.forRootAsync({
      inject: [APP_CONFIG],
      useFactory: (config: AppConfig) => ({
        pinoHttp: {
          level: config.nodeEnv === 'test' ? 'silent' : 'info',
          genReqId: (request, response) => {
            const header = request.headers['x-request-id'];
            const id = requestId(Array.isArray(header) ? header[0] : header);
            response.setHeader('x-request-id', id);
            return id;
          },
          redact: ['req.headers.authorization', 'req.headers.cookie', 'res.headers["set-cookie"]'],
        },
      }),
    }),
    DatabaseModule,
    HealthModule,
    IdentityModule,
    CatalogModule,
    CartModule,
    OrdersModule,
    PaymentCallbacksModule,
    CounterModule,
    ReportingModule,
  ],
})
export class AppModule {}
