import { TestBed } from '@angular/core/testing';
import { I18NEXT_INSTANCE } from 'angular-i18next';
import { createInstance } from 'i18next';
import { provideLanguages } from '../core/language/provide-languages';

// The first test of a file also loads its page, which takes long on a busy computer.
vi.setConfig({ testTimeout: 15_000 });

/** Runs before every test (see angular.json): English texts, and an error for a key without one. */
beforeEach(() => {
  // Test files can share one storage.
  localStorage.clear();
  TestBed.configureTestingModule({
    providers: [
      provideLanguages(),
      {
        provide: I18NEXT_INSTANCE,
        useFactory: () =>
          createInstance({
            saveMissing: true,
            missingKeyHandler: (_languages, _namespace, key) => {
              throw new Error(`There is no text for "${key}".`);
            },
          }),
      },
    ],
  });
});
