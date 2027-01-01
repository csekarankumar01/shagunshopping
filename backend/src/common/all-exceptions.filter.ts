import { type ArgumentsHost, Catch, type ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import type { Request, Response } from 'express';

/** Every error leaves the API as { statusCode, message, requestId }. */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(error: unknown, host: ArgumentsHost) {
    const http = host.switchToHttp();
    const { id } = http.getRequest<Request & { id?: unknown }>();
    const { statusCode, message } = describe(error);
    if (statusCode >= 500) this.logger.error(error);
    http.getResponse<Response>().status(statusCode).json({ statusCode, message, requestId: id });
  }
}

function describe(error: unknown): { statusCode: number; message: string | string[] } {
  if (error instanceof HttpException) {
    const body = error.getResponse();
    const message = typeof body === 'string' ? body : (body as { message?: string | string[] }).message;
    return { statusCode: error.getStatus(), message: message ?? error.message };
  }
  // Express's body parser marks errors caused by the client as safe to expose.
  const client = error as { status?: number; expose?: boolean; message?: string } | null;
  if (client?.expose && client.status && client.status < 500) {
    return { statusCode: client.status, message: client.message ?? 'Bad request' };
  }
  // Postgres refuses the NUL character in text (22021) and in JSON (22P05).
  const code = (error as { cause?: { code?: string } } | null)?.cause?.code;
  if (code === '22021' || code === '22P05') return { statusCode: 400, message: 'The request has characters that are not allowed' };
  return { statusCode: 500, message: 'Internal server error' };
}
