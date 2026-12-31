import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module.js';
import { APP_CONFIG } from './config/config.module.js';
import type { AppConfig } from './config/load-config.js';
import { loadEnvFile } from './config/load-env-file.js';
import { configureApp } from './configure-app.js';

loadEnvFile();
const app = await NestFactory.create(AppModule, { bufferLogs: true, abortOnError: false, rawBody: true });
const config = app.get<AppConfig>(APP_CONFIG);
app.useLogger(app.get(Logger));
configureApp(app, config);
// Local only for now; a deployment will need to listen on all addresses.
await app.listen(config.port, '127.0.0.1');
