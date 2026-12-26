import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { readApiError } from '../errors/api-error';
import { SKIP_ERROR_TOAST } from '../errors/error.interceptor';
import { ThemeService } from '../theme/theme.service';
import { StartupData } from './startup.models';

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
  private readonly loadedData = signal<StartupData | undefined>(undefined);
  private readonly lastFailure = signal<StartupFailure | undefined>(undefined);
  private readonly loading = signal(false);
  private currentLoad?: Promise<void>;

  readonly data = this.loadedData.asReadonly();
  /** Stays set while trying again, so the page does not jump. */
  readonly failure = this.lastFailure.asReadonly();
  readonly isLoading = this.loading.asReadonly();

  /** Never rejects: see `failure`. Simultaneous calls share one request. */
  load(): Promise<void> {
    this.currentLoad ??= this.request().finally(() => (this.currentLoad = undefined));
    return this.currentLoad;
  }

  private async request(): Promise<void> {
    this.loading.set(true);
    try {
      const data = await firstValueFrom(
        this.http.get<StartupData>(`${environment.apiUrl}/bootstrap`, {
          context: new HttpContext().set(SKIP_ERROR_TOAST, true),
        }),
      );
      // The account's theme wins over the one saved in this browser.
      this.theme.use(data.preferences.theme);
      this.loadedData.set(data);
      this.lastFailure.set(undefined);
    } catch (error) {
      this.lastFailure.set(toFailure(error));
    } finally {
      this.loading.set(false);
    }
  }
}

function toFailure(error: unknown): StartupFailure {
  const apiError = readApiError(error);
  if (apiError && REFUSED_ACCOUNT_CODES.includes(apiError.code)) {
    return { message: apiError.message, canRetry: false };
  }
  return {
    message: 'FeedbackHub could not be loaded. Check your connection and try again.',
    canRetry: true,
  };
}
