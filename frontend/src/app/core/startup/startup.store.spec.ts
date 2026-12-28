import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { errorInterceptor } from '../errors/error.interceptor';
import { LanguageService } from '../language/language.service';
import { NotificationService } from '../notifications/notification.service';
import { ColorService } from '../theme/color.service';
import { Theme, ThemeService } from '../theme/theme.service';
import { StartupStore } from './startup.store';

describe('StartupStore', () => {
  const url = `${environment.apiUrl}/bootstrap`;
  const theme = { theme: signal<Theme>('LIGHT'), use: (value: Theme) => theme.theme.set(value) };
  const notifications = { error: vi.fn() };
  const data = {
    user: { displayName: 'Demo User' },
    preferences: { theme: 'DARK', language: 'en' },
  };
  let store: StartupStore;
  let server: HttpTestingController;

  beforeEach(() => {
    vi.resetAllMocks();
    theme.theme.set('LIGHT');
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
    expect(theme.theme()).toBe('DARK');
    await store.ready;
  });

  it('saves a chosen theme in the account', async () => {
    const change = store.changeTheme('DARK');
    expect(theme.theme()).toBe('DARK');
    const save = server.expectOne(`${environment.apiUrl}/users/me/preferences`);
    expect([save.request.method, save.request.body]).toEqual(['PATCH', { theme: 'DARK' }]);
    save.flush({ theme: 'DARK' });
    await change;
    expect(theme.theme()).toBe('DARK');
  });

  it('goes back to the previous theme when it cannot be saved', async () => {
    const change = store.changeTheme('DARK');
    server
      .expectOne(`${environment.apiUrl}/users/me/preferences`)
      .flush(null, { status: 503, statusText: 'Failed' });
    await change;
    expect(theme.theme()).toBe('LIGHT');
    expect(notifications.error).toHaveBeenCalledOnce();
  });

  it('shows the colors of the account instead of the ones in this browser', async () => {
    const colors = TestBed.inject(ColorService);
    colors.replace({ main: '#111111', secondary: '#222222' });
    const load = store.load();
    const preferences = { ...data.preferences, mainColor: '#7c3aed', secondaryColor: null };
    server.expectOne(url).flush({ ...data, preferences });
    await load;
    expect(colors.colors()).toEqual({ main: '#7c3aed' });
  });

  it('keeps chosen colors when the session has ended', async () => {
    const load = store.load();
    const preferences = { ...data.preferences, mainColor: null, secondaryColor: null };
    server.expectOne(url).flush({ ...data, preferences });
    await load;

    const colors = TestBed.inject(ColorService);
    colors.use('main', '#7c3aed');
    const save = store.saveColors();
    server
      .expectOne(`${environment.apiUrl}/users/me/preferences`)
      .flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(await save).toBe(false);
    expect(colors.colors()).toEqual({ main: '#7c3aed' });
  });

  it('keeps a chosen theme and language when the session has ended', async () => {
    const preferencesUrl = `${environment.apiUrl}/users/me/preferences`;
    const ended = { status: 401, statusText: 'Unauthorized' };
    const themeChange = store.changeTheme('DARK');
    server.expectOne(preferencesUrl).flush(null, ended);
    await themeChange;
    expect(theme.theme()).toBe('DARK');

    const language = TestBed.inject(LanguageService);
    const languageChange = store.changeLanguage('ar');
    (await vi.waitFor(() => server.expectOne(preferencesUrl))).flush(null, ended);
    await languageChange;
    expect(language.language()).toBe('ar');
    await language.use('en');
  });

  it('applies the language of the account, and saves a new choice there', async () => {
    const language = TestBed.inject(LanguageService);
    const load = store.load();
    server.expectOne(url).flush({ ...data, preferences: { theme: 'DARK', language: 'ar' } });
    await load;
    expect(language.language()).toBe('ar');

    const change = store.changeLanguage('en');
    await vi.waitFor(() => expect(language.language()).toBe('en'));
    const save = await vi.waitFor(() =>
      server.expectOne(`${environment.apiUrl}/users/me/preferences`),
    );
    expect(save.request.body).toEqual({ language: 'en' });
    save.flush(null, { status: 503, statusText: 'Failed' });
    await change;
    // It could not be saved, so the account's language is back.
    expect(language.language()).toBe('ar');
    expect(notifications.error).toHaveBeenCalledOnce();
    await language.use('en');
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
