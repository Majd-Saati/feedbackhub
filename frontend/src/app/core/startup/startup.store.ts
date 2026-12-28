import { HttpClient, HttpContext, HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { readApiError } from '../errors/api-error';
import { SKIP_ERROR_TOAST } from '../errors/error.interceptor';
import { ColorService, Colors } from '../theme/color.service';
import { Theme, ThemeService } from '../theme/theme.service';
import {
  Category,
  CurrentUser,
  PreferenceChanges,
  Preferences,
  ProfileChanges,
  StartupData,
  Status,
  Taxonomy,
} from './startup.models';
import { Language, LanguageService } from '../language/language.service';

export interface StartupFailure {
  message: string;
  /** False when the API refuses this account, so the same request cannot succeed. */
  canRetry: boolean;
}

const REFUSED_ACCOUNT_CODES = [
  'EMAIL_NOT_VERIFIED',
  'EMAIL_ALREADY_USED',
  'REGISTRATION_NOT_ALLOWED',
];

/** Loads the user, preferences, settings and taxonomy with a single request. */
@Injectable({ providedIn: 'root' })
export class StartupStore {
  private readonly http = inject(HttpClient);
  private readonly theme = inject(ThemeService);
  private readonly colors = inject(ColorService);
  private readonly language = inject(LanguageService);
  private readonly loadedData = signal<StartupData | undefined>(undefined);
  private readonly lastFailure = signal<StartupFailure | undefined>(undefined);
  private readonly loading = signal(false);
  private currentLoad?: Promise<void>;
  private markReady!: () => void;

  readonly data = this.loadedData.asReadonly();
  /** For pages behind `authGuard`, which waits for the data. */
  readonly loaded = computed(() => {
    const data = this.loadedData();
    if (!data) throw new Error('The startup data is not loaded yet.');
    return data;
  });
  /** Stays set while trying again, so the page does not jump. */
  readonly failure = this.lastFailure.asReadonly();
  readonly isLoading = this.loading.asReadonly();
  /** Resolves once the data is loaded, even if that takes several tries. */
  readonly ready = new Promise<void>((resolve) => (this.markReady = resolve));

  /** Never rejects: see `failure`. Simultaneous calls share one request. */
  load(): Promise<void> {
    this.currentLoad ??= this.request().finally(() => (this.currentLoad = undefined));
    return this.currentLoad;
  }

  /** Undefined for a category that an admin added after the app was opened. */
  findCategory(id: string): Category | undefined {
    return this.loaded().taxonomy.categories.find((category) => category.id === id);
  }

  findStatus(id: string): Status | undefined {
    return this.loaded().taxonomy.statuses.find((status) => status.id === id);
  }

  /**
   * Shows the theme at once, and goes back if the account cannot be updated. After the session
   * ended it stays, in this browser only.
   */
  async changeTheme(theme: Theme): Promise<void> {
    const previous = this.theme.theme();
    if (theme === previous) return;
    this.theme.use(theme);
    try {
      await this.patchPreferences({ theme });
    } catch (error) {
      if (isSessionEnded(error)) return;
      // The interceptor explains the error. A newer choice stays.
      if (this.theme.theme() === theme) this.theme.use(previous);
    }
  }

  /** Works like `changeTheme`. */
  async changeLanguage(language: Language): Promise<void> {
    const previous = this.language.language();
    if (language === previous) return;
    await this.language.use(language);
    // Its texts could not be loaded, or a newer choice won.
    if (this.language.language() !== language) return;
    try {
      await this.patchPreferences({ language });
    } catch (error) {
      if (isSessionEnded(error)) return;
      // The interceptor explains the error. A newer choice stays.
      if (this.language.language() === language) await this.language.use(previous);
    }
  }

  /**
   * Saves the colors that are shown, and returns whether that worked. If not, the ones of the
   * account come back, except after the session ended, as with `changeTheme`.
   */
  async saveColors(): Promise<boolean> {
    const shown = this.colors.colors();
    const changes = toColorChanges(shown, this.loaded().preferences);
    if (!Object.keys(changes).length) return true;
    try {
      await this.patchPreferences(changes);
      return true;
    } catch (error) {
      // A newer choice stays, because it is saved next.
      if (!isSessionEnded(error) && this.colors.colors() === shown) {
        this.colors.replace(toColors(this.loaded().preferences));
      }
      return false;
    }
  }

  /** Rejects on failure, so the form can show the errors. */
  async savePreferences(changes: PreferenceChanges): Promise<Preferences> {
    const preferences = await this.patchPreferences(changes);
    this.theme.use(preferences.theme);
    await this.language.use(preferences.language);
    return preferences;
  }

  async saveProfile(changes: ProfileChanges): Promise<CurrentUser> {
    const user = await firstValueFrom(
      this.http.patch<CurrentUser>(`${environment.apiUrl}/users/me`, changes),
    );
    this.loadedData.update((data) => data && { ...data, user });
    return user;
  }

  /** For admins, after a change to the categories or statuses. */
  changeTaxonomy(changes: Partial<Taxonomy>): void {
    this.loadedData.update(
      (data) => data && { ...data, taxonomy: { ...data.taxonomy, ...changes } },
    );
  }

  private async patchPreferences(changes: PreferenceChanges): Promise<Preferences> {
    const preferences = await firstValueFrom(
      this.http.patch<Preferences>(`${environment.apiUrl}/users/me/preferences`, changes),
    );
    this.loadedData.update((data) => data && { ...data, preferences });
    return preferences;
  }

  private async request(): Promise<void> {
    this.loading.set(true);
    try {
      const data = await firstValueFrom(
        this.http.get<StartupData>(`${environment.apiUrl}/bootstrap`, {
          context: new HttpContext().set(SKIP_ERROR_TOAST, true),
        }),
      );
      // The account's theme, colors and language win over the ones saved in this browser.
      this.theme.use(data.preferences.theme);
      this.colors.replace(toColors(data.preferences));
      await this.language.use(data.preferences.language);
      this.loadedData.set(data);
      this.lastFailure.set(undefined);
      this.markReady();
    } catch (error) {
      this.lastFailure.set(this.toFailure(error));
    } finally {
      this.loading.set(false);
    }
  }

  private toFailure(error: unknown): StartupFailure {
    const apiError = readApiError(error);
    if (apiError && REFUSED_ACCOUNT_CODES.includes(apiError.code)) {
      return { message: apiError.message, canRetry: false };
    }
    return { message: this.language.t('session.loadFailed'), canRetry: true };
  }
}

function toColors({ mainColor, secondaryColor }: Preferences): Partial<Colors> {
  return {
    ...(mainColor && { main: mainColor }),
    ...(secondaryColor && { secondary: secondaryColor }),
  };
}

/** Only what differs, so a color chosen in another browser is not undone. */
function toColorChanges(shown: Partial<Colors>, saved: Preferences): PreferenceChanges {
  const mainColor = shown.main ?? null;
  const secondaryColor = shown.secondary ?? null;
  return {
    ...(mainColor !== saved.mainColor && { mainColor }),
    ...(secondaryColor !== saved.secondaryColor && { secondaryColor }),
  };
}

function isSessionEnded(error: unknown): boolean {
  return error instanceof HttpErrorResponse && error.status === HttpStatusCode.Unauthorized;
}
