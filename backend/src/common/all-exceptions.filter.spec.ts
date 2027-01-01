import { type ArgumentsHost, Logger, NotFoundException } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AllExceptionsFilter } from './all-exceptions.filter.js';

function run(error: unknown) {
  const sent: { status?: number; body?: unknown } = {};
  const response = {
    status(code: number) {
      sent.status = code;
      return this;
    },
    json(body: unknown) {
      sent.body = body;
    },
  };
  const host = {
    switchToHttp: () => ({ getResponse: () => response, getRequest: () => ({ id: 'req-1' }) }),
  } as unknown as ArgumentsHost;
  new AllExceptionsFilter().catch(error, host);
  return sent;
}

describe('AllExceptionsFilter', () => {
  beforeEach(() => vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {}));
  afterEach(() => vi.restoreAllMocks());

  it('hides the details of an unexpected error', () => {
    const sent = run(new Error('password=abc'));
    expect(sent).toEqual({ status: 500, body: { statusCode: 500, message: 'Internal server error', requestId: 'req-1' } });
    expect(JSON.stringify(sent)).not.toContain('abc');
  });

  it('keeps the status and message of an HTTP error', () =>
    expect(run(new NotFoundException('No such thing'))).toEqual({
      status: 404,
      body: { statusCode: 404, message: 'No such thing', requestId: 'req-1' },
    }));

  it('keeps a client error raised by the request parser', () => {
    const error = Object.assign(new SyntaxError('Unexpected token'), { status: 400, expose: true });
    expect(run(error).status).toBe(400);
  });
});
