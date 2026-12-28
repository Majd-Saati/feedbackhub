import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../core/auth/auth.service';
import { NotificationService } from '../../../core/notifications/notification.service';
import { StartupData } from '../../../core/startup/startup.models';
import { LanguageService } from '../../../core/language/language.service';
import { StartupStore } from '../../../core/startup/startup.store';
import { ThemeService } from '../../../core/theme/theme.service';
import { ConfirmService } from '../../../shared/ui/confirm/confirm.service';
import { ProfilePage } from './profile-page';

describe('ProfilePage', () => {
  const meUrl = `${environment.apiUrl}/users/me`;
  const preferencesUrl = `${meUrl}/preferences`;
  const data: StartupData = {
    user: {
      id: 'user-1',
      email: 'user@example.test',
      displayName: 'Demo User',
      avatarUrl: null,
      isAdmin: false,
    },
    preferences: {
      theme: 'LIGHT',
      language: 'en',
      defaultSort: 'MOST_VOTED',
      notifyOnComment: true,
      notifyOnVote: true,
      notifyOnStatusChange: true,
      notifyOnAccountDeletion: true,
      defaultCategoryId: 'category-2',
      defaultStatusId: null,
      mainColor: null,
      secondaryColor: null,
      customized: ['defaultSort'],
    },
    settings: { commentsRequireApproval: false, features: { voting: true } },
    taxonomy: {
      categories: [
        { id: 'category-1', name: 'Product', isActive: true },
        { id: 'category-2', name: 'Office', isActive: false },
        { id: 'category-3', name: 'Old', isActive: false },
      ],
      statuses: [],
    },
  };
  const theme = { theme: () => 'LIGHT', use: vi.fn() };
  const notifications = { success: vi.fn(), error: vi.fn() };
  const confirm = { ask: vi.fn() };
  const auth = { signOut: vi.fn() };
  let fixture: ComponentFixture<ProfilePage>;
  let server: HttpTestingController;
  let startup: StartupStore;

  beforeEach(async () => {
    vi.clearAllMocks();
    confirm.ask.mockResolvedValue(true);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: auth },
        { provide: ConfirmService, useValue: confirm },
        { provide: NotificationService, useValue: notifications },
        { provide: ThemeService, useValue: theme },
      ],
    });
    server = TestBed.inject(HttpTestingController);
    startup = TestBed.inject(StartupStore);
    const loaded = startup.load();
    server.expectOne(`${environment.apiUrl}/bootstrap`).flush(data);
    await loaded;
    fixture = TestBed.createComponent(ProfilePage);
    await fixture.whenStable();
  });

  const element = () => fixture.nativeElement as HTMLElement;
  const settle = async () => {
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
  };
  const click = (label: string) =>
    [...element().querySelectorAll('button')]
      .find(({ textContent }) => textContent.trim() === label)!
      .click();
  const fieldOf = <T extends HTMLElement>(label: string) => {
    const match = [...element().querySelectorAll('label')].find(({ textContent }) =>
      textContent.trim().startsWith(label),
    )!;
    return element().querySelector<T>(`#${match.htmlFor}`)!;
  };
  const type = (label: string, value: string) => {
    const input = fieldOf<HTMLInputElement>(label);
    input.value = value;
    input.dispatchEvent(new Event('input'));
  };
  const choose = (label: string, text: string) => {
    const select = fieldOf<HTMLSelectElement>(label);
    select.value = [...select.options].find((option) => option.text.trim() === text)!.value;
    select.dispatchEvent(new Event('change'));
  };
  const shownColor = () => document.documentElement.style.getPropertyValue('--chosen-main');
  const chosen = (label: string) =>
    fieldOf<HTMLSelectElement>(label).selectedOptions[0].text.trim();

  it('saves the profile and updates it everywhere', async () => {
    type('Name', 'New Name');
    expect(fixture.componentInstance.hasUnsavedChanges()).toBe(true);
    click('Save profile');
    const saved = server.expectOne(meUrl);
    expect([saved.request.method, saved.request.body]).toEqual([
      'PATCH',
      { displayName: 'New Name', avatarUrl: null },
    ]);
    saved.flush({ ...data.user, displayName: 'New Name' });
    await settle();
    expect(startup.loaded().user.displayName).toBe('New Name');
    expect(fixture.componentInstance.hasUnsavedChanges()).toBe(false);
    expect(notifications.success).toHaveBeenCalledWith('Your profile was saved.');
  });

  it('shows an error from the API next to the avatar address', async () => {
    type('Avatar address', 'http://example.test/me.png');
    click('Save profile');
    server.expectOne(meUrl).flush(
      {
        status: 400,
        code: 'VALIDATION_FAILED',
        message: 'Check the fields.',
        errors: [{ field: 'avatarUrl', message: 'Enter an image address that starts with https.' }],
      },
      { status: 400, statusText: 'Bad Request' },
    );
    await settle();
    expect(fieldOf('Avatar address').getAttribute('aria-invalid')).toBe('true');
    expect(element().textContent).toContain('Enter an image address that starts with https.');
  });

  it('shows what follows the application default', () => {
    expect(chosen('Theme')).toBe('Default (Light)');
    expect(chosen('Sort by')).toBe('Most voted');
    // Still in use, although it is retired. Other retired ones are not offered.
    expect(chosen('Category')).toBe('Office');
    expect(fieldOf('Category').textContent).not.toContain('Old');
  });

  it('switches off one kind of email', async () => {
    fieldOf('Someone votes for my request').click();
    await settle();
    click('Save preferences');
    const saved = server.expectOne(preferencesUrl);
    expect(saved.request.body).toEqual({ notifyOnVote: false });
    saved.flush({
      ...data.preferences,
      notifyOnVote: false,
      customized: ['defaultSort', 'notifyOnVote'],
    });
    await settle();
    expect(notifications.success).toHaveBeenCalledWith('Your preferences were saved.');
  });

  it('sends only the changed preferences', async () => {
    choose('Category', 'Product');
    choose('Sort by', 'Default');
    click('Save preferences');
    const saved = server.expectOne(preferencesUrl);
    expect(saved.request.body).toEqual({ defaultCategoryId: 'category-1', defaultSort: null });
    saved.flush({
      ...data.preferences,
      defaultCategoryId: 'category-1',
      defaultSort: 'NEWEST',
      customized: [],
    });
    await settle();
    expect(chosen('Category')).toBe('Product');
    expect(chosen('Sort by')).toBe('Default (Newest)');
  });

  it('applies a language or theme at once, without the save button', async () => {
    choose('Sort by', 'Newest');
    choose('Theme', 'Dark');
    choose('Language', 'العربية');
    const themeSaved = server.expectOne(preferencesUrl);
    expect(themeSaved.request.body).toEqual({ theme: 'DARK' });
    themeSaved.flush({ ...data.preferences, theme: 'DARK', customized: ['theme', 'defaultSort'] });
    await settle();
    expect(theme.use).toHaveBeenLastCalledWith('DARK');

    // The second choice waited for the first one.
    const languageSaved = server.expectOne(preferencesUrl);
    expect(languageSaved.request.body).toEqual({ language: 'ar' });
    languageSaved.flush({
      ...data.preferences,
      theme: 'DARK',
      language: 'ar',
      customized: ['theme', 'language', 'defaultSort'],
    });
    const language = TestBed.inject(LanguageService);
    await vi.waitFor(() => expect(language.language()).toBe('ar'));
    await settle();
    expect(localStorage.getItem('feedbackhub.language')).toBe('ar');
    expect(chosen('اللغة')).toBe('العربية');
    // The other fields still wait for the button.
    expect(chosen('الترتيب حسب')).toBe('الأحدث');
    expect(fixture.componentInstance.hasUnsavedChanges()).toBe(true);
  });

  it('shows the saved language again when a new one cannot be saved', async () => {
    choose('Language', 'العربية');
    server.expectOne(preferencesUrl).flush(null, { status: 503, statusText: 'Unavailable' });
    await settle();
    expect(TestBed.inject(LanguageService).language()).toBe('en');
    expect(chosen('Language')).toBe('Default (English)');
    expect(fixture.componentInstance.hasUnsavedChanges()).toBe(false);
  });

  it('follows a theme chosen in the menu, but keeps unsaved choices', async () => {
    choose('Sort by', 'Newest');
    const change = startup.changeTheme('DARK');
    server
      .expectOne(preferencesUrl)
      .flush({ ...data.preferences, theme: 'DARK', customized: ['theme', 'defaultSort'] });
    await change;
    await settle();
    expect(chosen('Theme')).toBe('Dark');
    expect(chosen('Sort by')).toBe('Newest');
  });

  it('deletes the account after a confirmation, then signs out', async () => {
    confirm.ask.mockResolvedValueOnce(false);
    click('Delete account');
    await settle();
    server.expectNone(meUrl);

    type('Name', 'Unsaved');
    click('Delete account');
    await settle();
    server.expectOne({ method: 'DELETE', url: meUrl }).flush(null, { status: 204, statusText: '' });
    await settle();
    expect(auth.signOut).toHaveBeenCalledWith('/signed-out');
    expect(fixture.componentInstance.hasUnsavedChanges()).toBe(false);
  });

  it('stays signed in when the account cannot be deleted', async () => {
    click('Delete account');
    await settle();
    server
      .expectOne({ method: 'DELETE', url: meUrl })
      .flush(null, { status: 503, statusText: 'Unavailable' });
    await settle();
    expect(auth.signOut).not.toHaveBeenCalled();
    expect(element().textContent).toContain('Delete account');
  });

  it('shows a color at once, and saves the last one after a pause', async () => {
    type('Main color', '#111111');
    type('Main color', '#7c3aed');
    await settle();
    expect(shownColor()).toBe('#7c3aed');
    server.expectNone(preferencesUrl);

    const saved = await vi.waitFor(() => server.expectOne(preferencesUrl));
    expect(saved.request.body).toEqual({ mainColor: '#7c3aed' });
    saved.flush({ ...data.preferences, mainColor: '#7c3aed' });
    await settle();
    expect(localStorage.getItem('feedbackhub.colors')).toBe('{"main":"#7c3aed"}');
    expect(fixture.componentInstance.hasUnsavedChanges()).toBe(false);

    click('Use the default colors');
    const reset = server.expectOne(preferencesUrl);
    expect(reset.request.body).toEqual({ mainColor: null });
    reset.flush(data.preferences);
    await settle();
    expect(shownColor()).toBe('');
    expect(fieldOf<HTMLInputElement>('Main color').value).toBe('#0f6674');
    expect(notifications.success).toHaveBeenCalledWith('The default colors are back.');
  });

  it('brings back the color of the account when a new one cannot be saved', async () => {
    type('Main color', '#7c3aed');
    const saved = await vi.waitFor(() => server.expectOne(preferencesUrl));
    saved.flush(null, { status: 503, statusText: 'Unavailable' });
    await settle();
    expect(shownColor()).toBe('');
    expect(fieldOf<HTMLInputElement>('Main color').value).toBe('#0f6674');
  });

  it('still saves a color when the page is left at once', () => {
    type('Main color', '#7c3aed');
    fixture.destroy();
    expect(server.expectOne(preferencesUrl).request.body).toEqual({ mainColor: '#7c3aed' });
  });
});
