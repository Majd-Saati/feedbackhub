import { HttpErrorResponse, HttpInterceptorFn, HttpStatusCode } from '@angular/common/http';
import { DOCUMENT, inject } from '@angular/core';
import { catchError, from, switchMap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';

/** Adds the token to requests for our API, and to no other address. */
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  if (!isApiAddress(request.url, inject(DOCUMENT).baseURI)) return next(request);

  const auth = inject(AuthService);
  return from(auth.getToken()).pipe(
    // Keycloak cannot be reached, which is a connection problem like any other.
    catchError(() => throwError(() => new HttpErrorResponse({ status: 0, url: request.url }))),
    switchMap((token) =>
      next(token ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : request),
    ),
    catchError((error: unknown) => {
      const isRefused =
        error instanceof HttpErrorResponse && error.status === HttpStatusCode.Unauthorized;
      if (isRefused) auth.markExpired();
      return throwError(() => error);
    }),
  );
};

/** Compares parsed addresses, so a look-alike such as localhost.evil.test:3000 fails. */
export function isApiAddress(address: string, baseAddress: string): boolean {
  if (!URL.canParse(address, baseAddress)) return false;
  const api = new URL(environment.apiUrl);
  const target = new URL(address, baseAddress);
  return target.origin === api.origin && `${target.pathname}/`.startsWith(`${api.pathname}/`);
}
