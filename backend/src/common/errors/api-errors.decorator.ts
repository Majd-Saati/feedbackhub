import { applyDecorators, HttpStatus } from '@nestjs/common';
import { ApiResponse } from '@nestjs/swagger';
import { ApiErrorDto } from './api-error.dto';

const descriptions = {
  [HttpStatus.BAD_REQUEST]: 'The input is invalid.',
  [HttpStatus.FORBIDDEN]: 'The user may not do this.',
  [HttpStatus.NOT_FOUND]: 'It does not exist.',
  [HttpStatus.CONFLICT]: 'The current data does not allow this.',
  [HttpStatus.TOO_MANY_REQUESTS]: 'The user reached a limit.',
};

/** Documents the error responses that a route can return. */
export const ApiErrors = (...statuses: (keyof typeof descriptions)[]) =>
  applyDecorators(
    ...statuses.map((status) =>
      ApiResponse({
        status,
        type: ApiErrorDto,
        description: descriptions[status],
      }),
    ),
  );
