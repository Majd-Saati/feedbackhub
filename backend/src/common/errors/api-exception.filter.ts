import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';
import { Prisma } from '../../generated/prisma/client';
import { ValidationFailedException } from '../validation/validation-failed.exception';
import { ApiErrorCode, ApiErrorDto } from './api-error.dto';
import { ApiException } from './api.exception';

const codesByStatus: Partial<Record<number, ApiErrorCode>> = {
  [HttpStatus.UNAUTHORIZED]: ApiErrorCode.Unauthenticated,
  [HttpStatus.FORBIDDEN]: ApiErrorCode.Forbidden,
  [HttpStatus.NOT_FOUND]: ApiErrorCode.NotFound,
  [HttpStatus.CONFLICT]: ApiErrorCode.Conflict,
  [HttpStatus.PAYLOAD_TOO_LARGE]: ApiErrorCode.PayloadTooLarge,
  [HttpStatus.TOO_MANY_REQUESTS]: ApiErrorCode.TooManyRequests,
  [HttpStatus.SERVICE_UNAVAILABLE]: ApiErrorCode.ServiceUnavailable,
};

/** Gives every error the same shape and keeps internal details in the logs. */
@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();
    const error = toApiError(exception);

    if (error.status >= 500) {
      this.logger.error(
        exception instanceof Error ? exception.stack : String(exception),
      );
    }
    if (error.status === Number(HttpStatus.UNAUTHORIZED)) {
      response.setHeader('WWW-Authenticate', 'Bearer');
    }
    response.status(error.status).json(error);
  }
}

function toApiError(exception: unknown): ApiErrorDto {
  if (exception instanceof ValidationFailedException) {
    return {
      status: exception.getStatus(),
      code: ApiErrorCode.ValidationFailed,
      message: exception.message,
      errors: exception.fieldErrors,
    };
  }
  if (exception instanceof ApiException) {
    return {
      status: exception.getStatus(),
      code: exception.code,
      message: exception.message,
      errors: exception.fieldErrors,
    };
  }
  if (exception instanceof HttpException) {
    return createError(exception.getStatus(), exception.message);
  }
  if (exception instanceof Prisma.PrismaClientKnownRequestError) {
    return fromDatabaseError(exception);
  }
  if (isRequestReadError(exception)) {
    return fromRequestReadError(exception);
  }
  return internalError();
}

function createError(status: number, message: string): ApiErrorDto {
  const fallback =
    status >= 500 ? ApiErrorCode.InternalError : ApiErrorCode.BadRequest;
  return { status, code: codesByStatus[status] ?? fallback, message };
}

function internalError(): ApiErrorDto {
  return createError(
    HttpStatus.INTERNAL_SERVER_ERROR,
    'Something went wrong on our side. Please try again.',
  );
}

/** A safety net. Services should report expected conflicts more precisely. */
function fromDatabaseError(
  error: Prisma.PrismaClientKnownRequestError,
): ApiErrorDto {
  switch (error.code) {
    case 'P2002':
      return createError(HttpStatus.CONFLICT, 'This already exists.');
    case 'P2003':
      return createError(
        HttpStatus.CONFLICT,
        'This is linked to other data, or refers to something that no longer exists.',
      );
    case 'P2025':
      return createError(HttpStatus.NOT_FOUND, 'This no longer exists.');
    default:
      return internalError();
  }
}

interface RequestReadError {
  status: number;
}

/** Raised by Express while reading the request, before Nest is involved. */
function isRequestReadError(error: unknown): error is RequestReadError {
  return (
    error instanceof Error &&
    'status' in error &&
    typeof error.status === 'number' &&
    error.status >= 400 &&
    error.status < 500
  );
}

function fromRequestReadError({ status }: RequestReadError): ApiErrorDto {
  const isTooLarge = status === Number(HttpStatus.PAYLOAD_TOO_LARGE);
  return createError(
    status,
    isTooLarge ? 'The request is too large.' : 'The request could not be read.',
  );
}
