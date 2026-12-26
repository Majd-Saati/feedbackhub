import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { errorInterceptor } from '../errors/error.interceptor';
import { NotificationService } from '../notifications/notification.service';
import { ThemeService } from '../theme/theme.service';
import { StartupStore } from './startup.store';

describe('StartupStore', () => {
  const url = `${environment.apiUrl}/bootstrap`;
  const theme = { use: vi.fn() };
  const notifications = { error: vi.fn() };
  const data = { user: { displayName: 'Demo User' }, preferences: { theme: 'DARK' } };
  let store: StartupStore;
  let server: HttpTestingController;

  beforeEach(() => {
    vi.resetAllMocks();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
        { provide: ThemeService, useValue: theme },
        { provide: NotificationService, useValue: notifications },
      ],
    });
    store = TestBed.inject(StartupStore);
    server = TestBed.inject(HttpTestingController);
  });

  const failWith = async (status: number, body: object | null) => {
    const load = store.load();
    server.expectOne(url).flush(body, { status, statusText: 'Failed' });
    await load;
  };

  it('loads the data and applies the theme of the account', async () => {
    const load = store.load();
    expect(store.isLoading()).toBe(true);
    server.expectOne(url).flush(data);
    await load;

    expect(store.isLoading()).toBe(false);
    expect(store.data()).toEqual(data);
    expect(theme.use).toHaveBeenCalledExactlyOnceWith('DARK');
  });

  it('shares one request between simultaneous calls', async () => {
    const loads = Promise.all([store.load(), store.load()]);
    server.expectOne(url).flush(data);
    await loads;
    expect(store.data()).toEqual(data);
  });

  it('can try again after a temporary problem, without a toast', async () => {
    await failWith(503, null);
    expect(store.failure()?.canRetry).toBe(true);
    expect(notifications.error).not.toHaveBeenCalled();

    const retry = store.load();
    expect(store.failure()).toBeDefined();
    server.expectOne(url).flush(data);
    await retry;
    expect(store.failure()).toBeUndefined();
    expect(store.data()).toEqual(data);
  });

  it.each([
    [403, 'EMAIL_NOT_VERIFIED'],
    [403, 'REGISTRATION_NOT_ALLOWED'],
    [409, 'EMAIL_ALREADY_USED'],
  ])('explains why the account is refused: %s %s', async (status, code) => {
    await failWith(status, { status, code, message: 'The reason.' });
    expect(store.failure()).toEqual({ message: 'The reason.', canRetry: false });
  });
});
