import {
  HttpContextToken,
  HttpErrorResponse,
  HttpInterceptorFn,
  HttpStatusCode,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { NotificationService } from '../notifications/notification.service';
import { readApiError } from './api-error';
import { LanguageService } from '../language/language.service';

/** For requests whose page shows the error itself, such as with a retry button. */
export const SKIP_ERROR_TOAST = new HttpContextToken(() => false);

/** Tells the user about a failed request, and always passes the error on. */
export const errorInterceptor: HttpInterceptorFn = (request, next) => {
  const notifications = inject(NotificationService);
  const language = inject(LanguageService);
  return next(request).pipe(
    catchError((error: unknown) => {
      const message = request.context.get(SKIP_ERROR_TOAST)
        ? undefined
        : toToastMessage(error, language);
      if (message) notifications.error(message);
      return throwError(() => error);
    }),
  );
};

/** Undefined when the error is shown in another place. */
function toToastMessage(error: unknown, language: LanguageService): string | undefined {
  const status = error instanceof HttpErrorResponse ? error.status : undefined;
  if (status === 0) return language.t('errors.unreachable');
  // The app offers to sign in again.
  if (status === HttpStatusCode.Unauthorized) return undefined;

  const apiError = readApiError(error);
  if (!apiError) return language.t('errors.unknown');
  // The form shows these next to its fields.
  if (apiError.errors?.length) return undefined;
  return apiError.message;
}
