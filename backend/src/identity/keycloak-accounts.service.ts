import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Environment } from '../config/environment';

const TIMEOUT_MS = 5000;

/** Checks and deletes accounts in Keycloak, using the API's own access. */
@Injectable()
export class KeycloakAccountsService {
  private readonly logger = new Logger(KeycloakAccountsService.name);

  constructor(private readonly config: ConfigService<Environment, true>) {}

  async exists(keycloakId: string): Promise<boolean> {
    const response = await this.callAccount('GET', keycloakId);
    return response.status !== 404;
  }

  /** Safe to repeat: an account that is already gone is not an error. */
  async remove(keycloakId: string): Promise<void> {
    await this.callAccount('DELETE', keycloakId);
  }

  private async callAccount(method: 'GET' | 'DELETE', keycloakId: string) {
    const adminUrl = this.realmUrl.replace('/realms/', '/admin/realms/');
    const token = await this.getAccessToken();
    return this.request(
      `${adminUrl}/users/${encodeURIComponent(keycloakId)}`,
      { method, headers: { Authorization: `Bearer ${token}` } },
      [404],
    );
  }

  private async getAccessToken(): Promise<string> {
    const response = await this.request(
      `${this.realmUrl}/protocol/openid-connect/token`,
      {
        method: 'POST',
        body: new URLSearchParams({
          grant_type: 'client_credentials',
          client_id: this.config.get('KEYCLOAK_CLIENT_ID', { infer: true }),
          client_secret: this.config.get('KEYCLOAK_CLIENT_SECRET', {
            infer: true,
          }),
        }),
      },
    );
    const { access_token } = (await response.json()) as {
      access_token: string;
    };
    return access_token;
  }

  private async request(
    url: string,
    init: RequestInit,
    expectedStatuses: number[] = [],
  ): Promise<Response> {
    let reason: string;
    try {
      const signal = AbortSignal.timeout(TIMEOUT_MS);
      const response = await fetch(url, { ...init, signal });
      if (response.ok || expectedStatuses.includes(response.status)) {
        return response;
      }
      reason = `status ${response.status}`;
    } catch (error) {
      reason = String(error);
    }
    this.logger.error(`Keycloak account request failed: ${reason}`);
    throw new ServiceUnavailableException(
      'Accounts cannot be reached right now. Please try again.',
    );
  }

  private get realmUrl(): string {
    return this.config.get('KEYCLOAK_INTERNAL_URL', { infer: true });
  }
}
