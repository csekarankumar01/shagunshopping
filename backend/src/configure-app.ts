import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AllExceptionsFilter } from './common/all-exceptions.filter.js';
import type { AppConfig } from './config/load-config.js';

/** Shared by main.ts and the tests, so tests exercise the real HTTP setup. */
export function configureApp(app: INestApplication, config: AppConfig): void {
  app.setGlobalPrefix('api/v1');
  // The website forwards requests from this machine, so trust its client address.
  app.getHttpAdapter().getInstance().set('trust proxy', 'loopback');
  const express = app.getHttpAdapter().getInstance();
  express.disable('x-powered-by');
  app.use((_request: unknown, response: { setHeader(name: string, value: string): void }, next: () => void) => {
    response.setHeader('x-content-type-options', 'nosniff');
    next();
  });
  app.enableCors({ origin: [config.frontendOrigin], credentials: true });
  app.useGlobalFilters(new AllExceptionsFilter());
  app.enableShutdownHooks();

  if (config.nodeEnv !== 'production') {
    const document = new DocumentBuilder().setTitle('ShagunShopping API').setVersion('1').build();
    SwaggerModule.setup('api/docs', app, () => SwaggerModule.createDocument(app, document));
  }
}
