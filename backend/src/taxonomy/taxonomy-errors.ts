import { HttpStatus } from '@nestjs/common';
import { ApiErrorCode } from '../common/errors/api-error.dto';
import { ApiException } from '../common/errors/api.exception';
import {
  isForeignKeyViolation,
  isUniqueViolation,
} from '../database/prisma-errors';

/** Explains the database rules that a category or status can break. */
export function toTaxonomyError(error: unknown): unknown {
  if (isUniqueViolation(error)) {
    const message = 'This name is already used. Choose another one.';
    return new ApiException(
      HttpStatus.CONFLICT,
      ApiErrorCode.NameAlreadyUsed,
      message,
      [{ field: 'name', message }],
    );
  }
  if (isForeignKeyViolation(error)) {
    return conflict(
      ApiErrorCode.InUse,
      'Existing requests use this. Retire it instead of deleting it.',
    );
  }
  return error;
}

export const lastActiveCategory = () =>
  conflict(
    ApiErrorCode.LastActiveCategory,
    'At least one category must stay active. Add or restore another one first.',
  );

export const defaultStatusRequired = () =>
  conflict(
    ApiErrorCode.DefaultStatusRequired,
    'New requests use this status. Choose another default first.',
  );

export const statusRetired = () =>
  conflict(
    ApiErrorCode.StatusRetired,
    'This status is retired. Restore it before making it the default.',
  );

export const listOutdated = () =>
  conflict(
    ApiErrorCode.ListOutdated,
    'The list has changed. Reload it and try again.',
  );

function conflict(code: ApiErrorCode, message: string) {
  return new ApiException(HttpStatus.CONFLICT, code, message);
}
