import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
  provideEnvironmentInitializer,
} from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideSpartanHlm } from '@spartan-ng/helm/utils';

import { routes } from './app.routes';
import { authInterceptor } from './core/auth/auth.interceptor';
import { AuthService } from './core/auth/auth.service';
import { errorInterceptor } from './core/errors/error.interceptor';
import { ThemeService } from './core/theme/theme.service';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    // Errors come last, so problems with the token are reported too.
    provideHttpClient(withInterceptors([errorInterceptor, authInterceptor])),
    // Before the router starts, because Keycloak's answer is in the address.
    provideAppInitializer(() => inject(AuthService).start()),
    provideSpartanHlm(),
    // Created at once, so every page follows the theme.
    provideEnvironmentInitializer(() => void inject(ThemeService)),
  ],
};
