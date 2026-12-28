import {
  EnvironmentProviders,
  inject,
  makeEnvironmentProviders,
  provideAppInitializer,
} from '@angular/core';
import { provideI18Next } from 'angular-i18next';
import { LanguageService } from './language.service';

/** Sets up the texts of the app, in the language saved in this browser. */
export function provideLanguages(): EnvironmentProviders {
  return makeEnvironmentProviders([
    provideI18Next(),
    provideAppInitializer(() => inject(LanguageService).start()),
  ]);
}
