import { HttpException, HttpStatus } from '@nestjs/common';
import { ApiErrorCode, FieldErrorDto } from './api-error.dto';

/** An expected error with a specific code that clients can react to. */
export class ApiException extends HttpException {
  constructor(
    status: HttpStatus,
    readonly code: ApiErrorCode,
    message: string,
    readonly fieldErrors?: FieldErrorDto[],
  ) {
    super(message, status);
  }
}
