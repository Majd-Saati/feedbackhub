import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { authInterceptor, isApiAddress } from './auth.interceptor';
import { AuthService } from './auth.service';

describe('authInterceptor', () => {
  const auth = { getToken: vi.fn(), markExpired: vi.fn() };
  const apiAddress = `${environment.apiUrl}/bootstrap`;
  let http: HttpClient;
  let server: HttpTestingController;

  /** Starts a request and waits until the token has been read. */
  const send = async (address: string) => {
    const response = firstValueFrom(http.get(address));
    response.catch(() => undefined);
    await new Promise((resolve) => setTimeout(resolve));
    // Wrapped, because returning the promise itself would also wait for the answer.
    return { response };
  };

  beforeEach(() => {
    vi.resetAllMocks();
    auth.getToken.mockResolvedValue('valid-token');
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: auth },
      ],
    });
    http = TestBed.inject(HttpClient);
    server = TestBed.inject(HttpTestingController);
  });

  afterEach(() => server.verify());

  it('sends the token to our API', async () => {
    const { response } = await send(apiAddress);
    const call = server.expectOne(apiAddress);
    expect(call.request.headers.get('Authorization')).toBe('Bearer valid-token');
    call.flush({ ok: true });
    expect(await response).toEqual({ ok: true });
  });

  it('does not send the token anywhere else', async () => {
    await send('https://images.example/avatar.json');
    const call = server.expectOne('https://images.example/avatar.json');
    expect(call.request.headers.has('Authorization')).toBe(false);
    expect(auth.getToken).not.toHaveBeenCalled();
  });

  it('marks the session as expired on 401 and passes the error on', async () => {
    const { response } = await send(apiAddress);
    server.expectOne(apiAddress).flush(null, { status: 401, statusText: 'Unauthorized' });
    await expect(response).rejects.toMatchObject({ status: 401 });
    expect(auth.markExpired).toHaveBeenCalled();
  });

  it('keeps the session on 403', async () => {
    const { response } = await send(apiAddress);
    server.expectOne(apiAddress).flush(null, { status: 403, statusText: 'Forbidden' });
    await expect(response).rejects.toMatchObject({ status: 403 });
    expect(auth.markExpired).not.toHaveBeenCalled();
  });

  it('reports a connection problem when the token cannot be renewed', async () => {
    auth.getToken.mockRejectedValue(new Error('offline'));
    const { response } = await send(apiAddress);
    await expect(response).rejects.toMatchObject({ status: 0 });
  });
});

describe('isApiAddress', () => {
  const page = 'http://localhost:4200/requests';

  it.each([environment.apiUrl, `${environment.apiUrl}/requests?page=2`])(
    'accepts %s',
    (address) => {
      expect(isApiAddress(address, page)).toBe(true);
    },
  );

  it.each([
    'http://localhost.evil.test:3000/api/requests',
    'http://localhost:3000.evil.test/api/requests',
    'http://localhost:3000@evil.test/api/requests',
    'http://localhost:3000/api-docs',
    'http://localhost:3000/api/../health/live',
    'http://localhost:8080/api/requests',
    '/api/requests',
  ])('rejects %s', (address) => {
    expect(isApiAddress(address, page)).toBe(false);
  });
});
