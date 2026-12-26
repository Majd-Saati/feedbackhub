import { applyDecorators, HttpStatus } from '@nestjs/common';
import { ApiResponse } from '@nestjs/swagger';
import { ApiErrorDto } from './api-error.dto';

const descriptions = {
  [HttpStatus.BAD_REQUEST]: 'The input is invalid.',
  [HttpStatus.NOT_FOUND]: 'It does not exist.',
  [HttpStatus.CONFLICT]: 'The current data does not allow this.',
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
