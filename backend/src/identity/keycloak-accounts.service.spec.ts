import type { ConfigService } from '@nestjs/config';
import type { Environment } from '../config/environment';
import { KeycloakAccountsService } from './keycloak-accounts.service';

const settings: Record<string, string> = {
  KEYCLOAK_INTERNAL_URL: 'http://keycloak:8080/realms/feedbackhub',
  KEYCLOAK_CLIENT_ID: 'feedbackhub-api',
  KEYCLOAK_CLIENT_SECRET: 'secret',
};

describe('KeycloakAccountsService', () => {
  const service = new KeycloakAccountsService({
    get: (key: string) => settings[key],
  } as unknown as ConfigService<Environment, true>);

  afterEach(() => jest.restoreAllMocks());

  function answerWith(status: number) {
    return jest
      .spyOn(global, 'fetch')
      .mockResolvedValueOnce(Response.json({ access_token: 'token' }))
      .mockResolvedValueOnce(new Response(null, { status }));
  }

  it('deletes the account in the right realm', async () => {
    const fetch = answerWith(204);
    await service.remove('some-id');
    expect(fetch).toHaveBeenLastCalledWith(
      'http://keycloak:8080/admin/realms/feedbackhub/users/some-id',
      expect.objectContaining({ method: 'DELETE' }),
    );
  });

  it('accepts an account that is already deleted', async () => {
    answerWith(404);
    await expect(service.remove('some-id')).resolves.toBeUndefined();
    answerWith(404);
    await expect(service.exists('some-id')).resolves.toBe(false);
  });

  it('reports a refusal or a failed connection as unavailable', async () => {
    jest.spyOn(service['logger'], 'error').mockReturnValue();
    answerWith(403);
    await expect(service.remove('some-id')).rejects.toThrow('try again');
    jest.spyOn(global, 'fetch').mockRejectedValue(new Error('refused'));
    await expect(service.exists('some-id')).rejects.toThrow('try again');
  });
});
