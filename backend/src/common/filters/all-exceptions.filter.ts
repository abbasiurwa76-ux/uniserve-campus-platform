import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { QueryFailedError, EntityNotFoundError } from 'typeorm';
import { MulterError } from 'multer';

/**
 * One consistent error shape for every failure:
 *   { statusCode, error, message, path, timestamp }
 *
 * - HttpExceptions keep their status and message (validation errors stay a string[]).
 * - Known PostgreSQL errors become meaningful 4xx responses instead of 500s.
 * - Anything unexpected is logged server-side and returned as a generic 500, so
 *   stack traces, SQL and table names never reach the client.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('ExceptionFilter');

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse();
    const request = ctx.getRequest();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: string | string[] = 'Internal server error';

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const body = exception.getResponse();
      message =
        typeof body === 'string'
          ? body
          : ((body as { message?: string | string[] }).message ?? exception.message);
    } else if (exception instanceof MulterError) {
      status = HttpStatus.BAD_REQUEST;
      message =
        exception.code === 'LIMIT_FILE_SIZE'
          ? 'File is too large (max 5 MB)'
          : exception.code === 'LIMIT_FILE_COUNT'
            ? 'Too many files (max 5)'
            : 'Invalid file upload';
    } else if (exception instanceof EntityNotFoundError) {
      status = HttpStatus.NOT_FOUND;
      message = 'Resource not found';
    } else if (exception instanceof QueryFailedError) {
      const code = (exception as QueryFailedError & { driverError?: { code?: string } }).driverError
        ?.code;
      switch (code) {
        case '23505':
          status = HttpStatus.CONFLICT;
          message = 'A record with these details already exists';
          break;
        case '23503':
          status = HttpStatus.BAD_REQUEST;
          message = 'Referenced record does not exist or is still in use';
          break;
        case '23514':
        case '22P02':
        case '22007':
        case '22008':
        case '22001':
          status = HttpStatus.BAD_REQUEST;
          message = 'Invalid input data';
          break;
        default:
          break;
      }
    } else if (exception instanceof Error && exception.message?.startsWith('Invalid file type')) {
      status = HttpStatus.BAD_REQUEST;
      message = exception.message;
    }

    if (status >= 500) {
      this.logger.error(
        `${request.method} ${request.url} -> ${(exception as Error)?.message ?? exception}`,
        (exception as Error)?.stack,
      );
    }

    response.status(status).json({
      statusCode: status,
      error: HttpStatus[status] ?? 'Error',
      message,
      path: request.url,
      timestamp: new Date().toISOString(),
    });
  }
}
