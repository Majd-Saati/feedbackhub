import { HttpErrorResponse } from '@angular/common/http';

/** The body of every error from the API (ApiErrorDto in the backend). */
export interface ApiError {
  status: number;
  /** Stable, so it is safe to compare. */
  code: string;
  /** Written for the user. It may change, so never compare it. */
  message: string;
  errors?: FieldError[];
}

export interface FieldError {
  field: string;
  message: string;
}

/** Undefined when the answer did not come from our API, for example from a proxy. */
export function readApiError(error: unknown): ApiError | undefined {
  if (!(error instanceof HttpErrorResponse)) return undefined;
  const body: unknown = error.error;
  return isApiError(body) ? body : undefined;
}

function isApiError(body: unknown): body is ApiError {
  return (
    typeof body === 'object' &&
    body !== null &&
    'code' in body &&
    typeof body.code === 'string' &&
    'message' in body &&
    typeof body.message === 'string'
  );
}
