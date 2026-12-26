import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
  provideEnvironmentInitializer,
} from '@angular/core';
import {
  TitleStrategy,
  provideRouter,
  withComponentInputBinding,
  withInMemoryScrolling,
} from '@angular/router';
import { provideSpartanHlm } from '@spartan-ng/helm/utils';

import { routes } from './app.routes';
import { authInterceptor } from './core/auth/auth.interceptor';
import { AuthService } from './core/auth/auth.service';
import { errorInterceptor } from './core/errors/error.interceptor';
import { AppTitleStrategy } from './core/layout/app-title.strategy';
import { StartupStore } from './core/startup/startup.store';
import { ThemeService } from './core/theme/theme.service';

async function start(): Promise<void> {
  const auth = inject(AuthService);
  const startup = inject(StartupStore);
  await auth.start();
  // Not awaited, so the page can show that it is loading.
  if (auth.status() === 'signed-in') void startup.load();
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled' }),
    ),
    { provide: TitleStrategy, useClass: AppTitleStrategy },
    // Errors come last, so problems with the token are reported too.
    provideHttpClient(withInterceptors([errorInterceptor, authInterceptor])),
    // Before the router starts, because Keycloak's answer is in the address.
    provideAppInitializer(start),
    provideSpartanHlm(),
    // Created at once, so every page follows the theme.
    provideEnvironmentInitializer(() => void inject(ThemeService)),
  ],
};
