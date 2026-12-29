import { TestBed } from '@angular/core/testing';
import { AuthService, KEYCLOAK } from './auth.service';

describe('AuthService', () => {
  const keycloak = {
    token: undefined as string | undefined,
    init: vi.fn(),
    login: vi.fn(),
    logout: vi.fn(),
    updateToken: vi.fn(),
  };
  let auth: AuthService;

  const signIn = async () => {
    keycloak.token = 'valid-token';
    keycloak.init.mockResolvedValue(true);
    await auth.start();
  };

  beforeEach(() => {
    vi.resetAllMocks();
    keycloak.token = undefined;
    TestBed.configureTestingModule({ providers: [{ provide: KEYCLOAK, useValue: keycloak }] });
    auth = TestBed.inject(AuthService);
  });

  it('starts with PKCE and is signed in after returning from Keycloak', async () => {
    await signIn();
    expect(keycloak.init).toHaveBeenCalledWith(expect.objectContaining({ pkceMethod: 'S256' }));
    expect(auth.status()).toBe('signed-in');
  });

  it('is signed out when nobody came back from Keycloak', async () => {
    keycloak.init.mockResolvedValue(false);
    await auth.start();
    expect(auth.status()).toBe('signed-out');
    expect(await auth.getToken()).toBeUndefined();
  });

  it('reports a sign-in that could not be completed', async () => {
    keycloak.init.mockRejectedValue(new Error('invalid code'));
    await auth.start();
    expect(auth.status()).toBe('failed');
  });

  it('returns to the requested page after sign-in, and keeps the language', async () => {
    document.documentElement.lang = 'ar';
    await auth.signIn('/requests?page=2');
    document.documentElement.lang = 'en';
    expect(keycloak.login).toHaveBeenCalledWith({
      redirectUri: `${location.origin}/requests?page=2`,
      locale: 'ar',
    });
  });

  it('ends the Keycloak session on sign-out', async () => {
    await auth.signOut('/');
    expect(keycloak.logout).toHaveBeenCalledWith({ redirectUri: `${location.origin}/` });
  });

  it('renews the token before it is used', async () => {
    await signIn();
    keycloak.updateToken.mockImplementation(async () => {
      keycloak.token = 'new-token';
    });
    expect(await auth.getToken()).toBe('new-token');
  });

  it('expires when Keycloak refuses to renew the token', async () => {
    await signIn();
    keycloak.updateToken.mockImplementation(async () => {
      keycloak.token = undefined;
      throw new Error('refused');
    });
    expect(await auth.getToken()).toBeUndefined();
    expect(auth.status()).toBe('expired');
  });

  it('stays signed in when Keycloak cannot be reached', async () => {
    await signIn();
    keycloak.updateToken.mockRejectedValue(new Error('offline'));
    await expect(auth.getToken()).rejects.toThrow('offline');
    expect(auth.status()).toBe('signed-in');
  });
});
