import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { environment } from '../../../../environments/environment';
import { StartupStore } from '../../../core/startup/startup.store';
import { startupData } from '../../../testing/startup-data';
import { Settings } from '../data-access/settings.api';
import { openAdmin } from '../testing/open-admin';

describe('SettingsPage', () => {
  const url = `${environment.apiUrl}/admin/settings`;
  const settings: Settings = {
    'registration.policy': 'OPEN',
    'registration.allowedDomains': ['company.com'],
    'comments.requireApproval': false,
    'submissions.dailyLimit': 5,
    'features.voting': true,
    'preferences.theme': 'SYSTEM',
    'preferences.language': 'en',
    'preferences.defaultSort': 'NEWEST',
    'preferences.notifyOnComment': true,
    'preferences.notifyOnVote': true,
    'preferences.notifyOnStatusChange': true,
    'preferences.notifyOnAccountDeletion': true,
  };
  let page: Awaited<ReturnType<typeof openAdmin>>;

  const choosePolicy = async (index: number) => {
    const select = page.query<HTMLSelectElement>('select')!;
    select.selectedIndex = index;
    select.dispatchEvent(new Event('change'));
    await page.settle();
  };
  const save = () => {
    page.clickButton('Save settings');
    return page.server.expectOne({ method: 'PATCH', url });
  };

  beforeEach(async () => {
    page = await openAdmin('/admin/settings');
    page.server.expectOne(url).flush(settings);
    await page.settle();
  });

  it('sends only what was changed, and updates the app', async () => {
    page.fill('input[type=number]', '7');
    const change = save();
    expect(change.request.body).toEqual({ 'submissions.dailyLimit': 7 });
    change.flush({ ...settings, 'submissions.dailyLimit': 7 });
    await page.settle();
    page.server.expectOne(`${environment.apiUrl}/bootstrap`).flush({
      ...startupData,
      settings: { commentsRequireApproval: true, features: { voting: false } },
    });
    await page.settle();
    expect(TestBed.inject(StartupStore).loaded().settings.features.voting).toBe(false);
    expect(page.notifications.success).toHaveBeenCalledWith('The settings were saved.');
    await TestBed.inject(Router).navigateByUrl('/admin/statuses');
    expect(page.confirm.ask).not.toHaveBeenCalled();
  });

  it('changes the default for one kind of email', async () => {
    const label = [...page.query('app-settings-form')!.querySelectorAll('label')].find(
      ({ textContent }) => textContent.includes('Someone votes for their request'),
    )!;
    label.click();
    await page.settle();
    expect(save().request.body).toEqual({ 'preferences.notifyOnVote': false });
  });

  it.each(['0', '101', '2.5'])('refuses a daily limit of %s', async (limit) => {
    page.fill('input[type=number]', limit);
    page.clickButton('Save settings');
    await page.settle();
    page.server.expectNone({ method: 'PATCH', url });
    expect(page.text()).toContain('Enter a whole number from 1 to 100.');
  });

  it('asks for domains only when they matter', async () => {
    expect(page.query('textarea')).toBeNull();
    await choosePolicy(2);
    expect(page.query<HTMLTextAreaElement>('textarea')!.value).toBe('company.com');
    page.fill('textarea', 'company.com, example.org\n');
    expect(save().request.body).toEqual({
      'registration.policy': 'RESTRICTED_DOMAINS',
      'registration.allowedDomains': ['company.com', 'example.org'],
    });
  });

  it('does not send domains that are hidden again', async () => {
    await choosePolicy(2);
    page.fill('textarea', 'not a domain');
    await choosePolicy(1);
    expect(save().request.body).toEqual({ 'registration.policy': 'INVITE_ONLY' });
  });

  it('shows the errors of the API next to the field, and asks before leaving', async () => {
    await choosePolicy(2);
    page.fill('textarea', '');
    const message = 'Add at least one domain, or choose another policy.';
    save().flush(
      {
        status: 400,
        code: 'VALIDATION_FAILED',
        message: '',
        errors: [{ field: 'registration.allowedDomains', message }],
      },
      { status: 400, statusText: 'Bad Request' },
    );
    await page.settle();
    expect(page.query('app-textarea-field')!.textContent).toContain(message);
    page.confirm.ask.mockResolvedValueOnce(false);
    await TestBed.inject(Router).navigateByUrl('/admin/statuses');
    expect(TestBed.inject(Router).url).toBe('/admin/settings');
  });
});
