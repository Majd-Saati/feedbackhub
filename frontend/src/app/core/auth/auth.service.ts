import { DOCUMENT, Injectable, InjectionToken, inject, signal } from '@angular/core';
import Keycloak from 'keycloak-js';
import { environment } from '../../../environments/environment';

export const KEYCLOAK = new InjectionToken<Keycloak>('KEYCLOAK', {
  providedIn: 'root',
  factory: () => new Keycloak(environment.keycloak),
});

/**
 * - `failed`: Keycloak sent the user back, but sign-in could not be completed.
 * - `expired`: the session ended while the app was open.
 */
export type SessionStatus = 'signed-out' | 'signed-in' | 'failed' | 'expired';

/** Long enough for a request to arrive before its token expires. */
const MIN_TOKEN_SECONDS = 30;

/**
 * Signs in through Keycloak (Authorization Code flow with PKCE).
 * Tokens stay in memory, so a page reload asks Keycloak again, without a password
 * as long as its session lasts.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly keycloak = inject(KEYCLOAK);
  private readonly document = inject(DOCUMENT);
  private readonly currentStatus = signal<SessionStatus>('signed-out');

  readonly status = this.currentStatus.asReadonly();

  /** Completes sign-in when Keycloak has just sent the user back. */
  async start(): Promise<void> {
    try {
      const isSignedIn = await this.keycloak.init({
        pkceMethod: 'S256',
        // The hidden frame needs third-party cookies, which browsers block.
        checkLoginIframe: false,
      });
      this.currentStatus.set(isSignedIn ? 'signed-in' : 'signed-out');
    } catch {
      this.currentStatus.set('failed');
    }
  }

  /** Leaves the app, and returns to the given path afterwards. */
  async signIn(returnPath: string): Promise<void> {
    await this.keycloak.login({
      redirectUri: this.toAddress(returnPath),
      // Keycloak's page opens in the language that the app shows.
      locale: this.document.documentElement.lang,
    });
  }

  /** Comes back to the start page, which opens Keycloak's sign-in page. */
  async signOut(): Promise<void> {
    await this.keycloak.logout({ redirectUri: this.toAddress('/') });
  }

  /**
   * A token that is still valid, or undefined when nobody is signed in.
   * Rejects when Keycloak cannot be reached. Simultaneous calls share one refresh.
   */
  async getToken(): Promise<string | undefined> {
    if (this.currentStatus() !== 'signed-in') return undefined;
    try {
      await this.keycloak.updateToken(MIN_TOKEN_SECONDS);
    } catch (error) {
      // Keycloak clears the tokens only when it refuses to renew them.
      if (this.keycloak.token) throw error;
      this.markExpired();
    }
    return this.keycloak.token;
  }

  /** The user decides when to sign in again, so typed text is not lost. */
  markExpired(): void {
    if (this.currentStatus() === 'signed-in') this.currentStatus.set('expired');
  }

  private toAddress(path: string): string {
    return new URL(path, this.document.location.origin).href;
  }
}
