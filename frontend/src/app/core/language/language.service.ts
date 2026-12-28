import { Directionality } from '@angular/cdk/bidi';
import { DOCUMENT, Injectable, computed, inject, signal } from '@angular/core';
import { I18NEXT_SERVICE } from 'angular-i18next';
import { NotificationService } from '../notifications/notification.service';
import { TranslationKey, en } from './translations/en';

/** The same values as the API, so a preference needs no conversion. */
export const languages = ['en', 'ar'] as const;
export type Language = (typeof languages)[number];

/** Also used by public/theme-init.js, which runs before Angular. */
const STORAGE_KEY = 'feedbackhub.language';
const NAMESPACE = 'translation';

/** Shows the app in the chosen language and remembers it for the next page load. */
@Injectable({ providedIn: 'root' })
export class LanguageService {
  private readonly i18next = inject(I18NEXT_SERVICE);
  private readonly document = inject(DOCUMENT);
  private readonly directionality = inject(Directionality);
  private readonly notifications = inject(NotificationService);
  private readonly shown = signal<Language>('en');
  private wanted: Language = 'en';
  private lastChange = Promise.resolve();

  readonly language = this.shown.asReadonly();
  readonly direction = computed(() => (this.shown() === 'ar' ? 'rtl' : 'ltr'));

  constructor() {
    // English is part of the app, so this needs no waiting, and there is always a text to show.
    void this.i18next.init({
      lng: 'en',
      fallbackLng: 'en',
      initAsync: false,
      resources: { en: { [NAMESPACE]: en } },
      // Angular escapes every text itself.
      interpolation: { escapeValue: false },
      showSupportNotice: false,
    });
    this.show('en');
  }

  /** Before the first page, so it does not appear in English and then change. */
  async start(): Promise<void> {
    const saved = readSavedLanguage();
    if (saved !== this.shown()) await this.use(saved);
  }

  /** Never rejects. If the texts cannot be downloaded, the user is told and nothing changes. */
  async use(language: Language): Promise<void> {
    this.wanted = language;
    try {
      await this.loadTexts(language);
    } catch {
      if (this.wanted !== language) return;
      this.wanted = this.shown();
      this.notifications.error(this.t('errors.languageNotLoaded'));
      return;
    }
    // One after the other, so two quick choices cannot leave a mix of both languages.
    this.lastChange = this.lastChange.then(() => this.change(language));
    await this.lastChange;
  }

  /**
   * For texts outside a template. Inside `computed` they follow the language, as the
   * `i18nextEager` pipe does in templates.
   */
  t(key: TranslationKey, values?: Record<string, unknown>): string {
    this.shown();
    return this.i18next.t(key, values);
  }

  /** For texts that only some languages have. */
  find(key: string): string | undefined {
    this.shown();
    return this.i18next.exists(key) ? this.i18next.t(key) : undefined;
  }

  /** The choices of a select field, named by the texts of one group. */
  options<Value extends string>(
    values: readonly Value[],
    toKey: (value: Value) => TranslationKey,
  ): { value: Value; label: string }[] {
    return values.map((value) => ({ value, label: this.t(toKey(value)) }));
  }

  private async loadTexts(language: Language): Promise<void> {
    if (this.i18next.hasResourceBundle(language, NAMESPACE)) return;
    const { ar } = await import('./translations/ar');
    this.i18next.addResourceBundle('ar', NAMESPACE, ar);
  }

  private async change(language: Language): Promise<void> {
    // A newer choice wins.
    if (this.wanted !== language) return;
    await this.i18next.changeLanguage(language);
    this.show(language);
    saveLanguage(language);
  }

  private show(language: Language): void {
    this.shown.set(language);
    const { documentElement } = this.document;
    documentElement.lang = language;
    documentElement.dir = this.direction();
    // Angular CDK reads the direction only once. Menus and their arrow keys depend on it.
    this.directionality.valueSignal.set(this.direction());
    this.directionality.change.emit(this.direction());
  }
}

function readSavedLanguage(): Language {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return languages.find((language) => language === saved) ?? 'en';
  } catch {
    return 'en';
  }
}

function saveLanguage(language: Language): void {
  try {
    localStorage.setItem(STORAGE_KEY, language);
  } catch {
    // Storage can be blocked. The language still works until the page reloads.
  }
}
