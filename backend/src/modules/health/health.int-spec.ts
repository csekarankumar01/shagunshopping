import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { testDatabaseUrl } from '../../../test/test-database.js';
import { AppModule } from '../../app.module.js';
import { loadConfig } from '../../config/load-config.js';
import { configureApp } from '../../configure-app.js';
import { DATABASE } from '../../database/database.module.js';

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = testDatabaseUrl();
process.env.FRONTEND_ORIGIN = 'http://localhost:3000';

async function start(database?: object) {
  const builder = Test.createTestingModule({ imports: [AppModule] });
  if (database) builder.overrideProvider(DATABASE).useValue(database);
  const app = (await builder.compile()).createNestApplication({ logger: false });
  configureApp(app, loadConfig(process.env));
  await app.init();
  return app;
}

describe('GET /api/v1/health', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await start();
  });
  afterAll(() => app.close());

  it('reports ok when the database is up', async () => {
    const reply = await request(app.getHttpServer()).get('/api/v1/health');
    expect(reply.status).toBe(200);
    expect(reply.body).toEqual({ status: 'ok', database: 'up' });
    expect(reply.headers['x-request-id']).toBeTruthy();
  });

  it('allows the website, and no other origin, to call it from a browser', async () => {
    const own = await request(app.getHttpServer()).get('/api/v1/health').set('Origin', 'http://localhost:3000');
    const other = await request(app.getHttpServer()).get('/api/v1/health').set('Origin', 'http://evil.test');
    expect(own.headers['access-control-allow-origin']).toBe('http://localhost:3000');
    expect(other.headers['access-control-allow-origin']).not.toBe('http://evil.test');
  });

  it('publishes API documentation', async () => {
    const reply = await request(app.getHttpServer()).get('/api/docs-json');
    expect(reply.status).toBe(200);
    expect(Object.keys(reply.body.paths)).toContain('/api/v1/health');
  });
});

describe('GET /api/v1/health with the database down', () => {
  it('still says the server itself is up, without asking the database', async () => {
    const ping = vi.fn(async () => false);
    const app = await start({ ping, close: async () => {} });
    const reply = await request(app.getHttpServer()).get('/api/v1/health/live');
    await app.close();
    expect(reply.status).toBe(200);
    expect(ping).not.toHaveBeenCalled();
  });

  it('answers 503', async () => {
    const app = await start({ ping: async () => false, close: async () => {} });
    const reply = await request(app.getHttpServer()).get('/api/v1/health');
    await app.close();
    expect(reply.status).toBe(503);
    expect(reply.body).toEqual({ status: 'error', database: 'down' });
  });
});
