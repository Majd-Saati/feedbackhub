import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { LanguageService } from '../language/language.service';
import { ApiError, readApiError } from './api-error';

/** The API answers in English, so its messages are replaced before anything shows them. */
export const errorTranslationInterceptor: HttpInterceptorFn = (request, next) => {
  const language = inject(LanguageService);
  return next(request).pipe(
    catchError((error: unknown) => throwError(() => translate(error, language))),
  );
};

function translate(error: unknown, language: LanguageService): unknown {
  const apiError = readApiError(error);
  if (!apiError || !(error instanceof HttpErrorResponse)) return error;

  const byCode = language.find(`apiErrors.codes.${apiError.code}`);
  const translated: ApiError = {
    ...apiError,
    message: byCode ?? apiError.message,
    errors: apiError.errors?.map(({ field, message }) => ({
      field,
      message:
        // Such as a name that is already used. Its own message says more than the field's.
        (apiError.code === 'VALIDATION_FAILED'
          ? language.find(`apiErrors.fields.${field}`)
          : byCode) ?? message,
    })),
  };
  return new HttpErrorResponse({
    error: translated,
    headers: error.headers,
    status: error.status,
    statusText: error.statusText,
    url: error.url ?? undefined,
  });
}
