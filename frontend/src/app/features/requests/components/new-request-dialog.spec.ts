import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { apiUrl, openRequests } from '../testing/open-requests';
import { buildRequest } from '../testing/request-fixtures';

describe('NewRequestDialog', () => {
  const listUrl = '/requests?sort=NEWEST';
  const currentUrl = () => TestBed.inject(Router).url;
  let page: Awaited<ReturnType<typeof openRequests>>;

  beforeEach(async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    page = await openRequests(listUrl);
    page.server
      .expectOne(({ method, url }) => method === 'GET' && url === apiUrl)
      .flush({ items: [], total: 0, page: 1, pageSize: 20 });
    await page.settle();
    page.clickButton('New request');
    await page.settle();
  });

  afterEach(() => vi.unstubAllGlobals());

  const fillForm = () => {
    page.dialog.fill('input', 'Export reports');
    page.dialog.fill('textarea', 'By hand every week.');
    const select = document.querySelector<HTMLSelectElement>('app-new-request-dialog select')!;
    page.dialog.fill('select', select.options[1].value);
  };
  const pressEnter = (selector: string, options: KeyboardEventInit = {}) => {
    const event = new KeyboardEvent('keydown', {
      key: 'Enter',
      bubbles: true,
      cancelable: true,
      ...options,
    });
    document.querySelector(`app-new-request-dialog ${selector}`)!.dispatchEvent(event);
    return event;
  };
  const pressEscape = async () => {
    document.body.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
    );
    await page.settle();
  };

  it('sends a new request once and opens it', async () => {
    fillForm();
    page.dialog.clickButton('Send request');
    page.dialog.clickButton('Send request');
    const sent = page.server.expectOne({ method: 'POST', url: apiUrl });
    expect(sent.request.body).toEqual({
      title: 'Export reports',
      description: 'By hand every week.',
      categoryId: 'category-1',
    });
    sent.flush({ ...buildRequest(), description: 'By hand every week.' });
    await page.settle();
    expect(page.dialog.isOpen()).toBe(false);
    expect(currentUrl()).toBe('/requests/request-1');
    expect(page.confirm.ask).not.toHaveBeenCalled();
    expect(page.notifications.success).toHaveBeenCalledWith('Your request was sent.');
  });

  it('is sent with Enter from every field', async () => {
    for (const field of ['input', 'select', 'textarea']) {
      expect(pressEnter(field).defaultPrevented).toBe(true);
      await page.settle();
      expect(page.dialog.text()).toContain('Title is required.');
    }
    fillForm();
    pressEnter('textarea');
    page.server.expectOne({ method: 'POST', url: apiUrl });
  });

  it('is not sent by Shift and Enter, a held key, or Enter on a button', () => {
    fillForm();
    expect(pressEnter('textarea', { shiftKey: true }).defaultPrevented).toBe(false);
    pressEnter('textarea', { repeat: true });
    expect(pressEnter('button[type=button]').defaultPrevented).toBe(false);
    page.server.expectNone(apiUrl);
  });

  it('keeps Enter for new lines on a touch screen', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    fillForm();
    expect(pressEnter('textarea').defaultPrevented).toBe(false);
    page.server.expectNone(apiUrl);
  });

  it('offers only active categories, and sends nothing while incomplete', async () => {
    expect(page.dialog.text()).toContain('Product');
    expect(page.dialog.text()).not.toContain('Office');
    page.dialog.clickButton('Send request');
    await page.settle();
    page.server.expectNone(apiUrl);
    expect(page.dialog.text()).toContain('Title is required.');
  });

  it('shows errors from the API and keeps the text', async () => {
    fillForm();
    page.dialog.clickButton('Send request');
    page.server.expectOne({ method: 'POST', url: apiUrl }).flush(
      {
        status: 400,
        code: 'VALIDATION_FAILED',
        message: 'Check the fields.',
        errors: [
          { field: 'title', message: 'Enter a title.' },
          { field: 'other', message: 'Something else.' },
        ],
      },
      { status: 400, statusText: 'Bad Request' },
    );
    await page.settle();
    expect(page.dialog.text()).toContain('Enter a title.');
    expect(page.notifications.error).toHaveBeenCalledWith('Something else.');
    const title = document.querySelector<HTMLInputElement>('app-new-request-dialog input')!;
    expect(title.value).toBe('Export reports');
  });

  it('closes at once while nothing is written', async () => {
    await pressEscape();
    expect(page.dialog.isOpen()).toBe(false);
    expect(page.confirm.ask).not.toHaveBeenCalled();
  });

  it('asks before the written text is lost', async () => {
    fillForm();
    page.confirm.ask.mockResolvedValueOnce(false);
    await pressEscape();
    expect(page.dialog.isOpen()).toBe(true);
    page.dialog.clickButton('Cancel');
    await page.settle();
    expect(page.dialog.isOpen()).toBe(false);
    expect(page.confirm.ask).toHaveBeenCalledTimes(2);
  });

  it('asks before leaving the page, and then closes with it', async () => {
    fillForm();
    page.confirm.ask.mockResolvedValueOnce(false);
    await TestBed.inject(Router).navigateByUrl('/requests/request-1');
    expect(currentUrl()).toBe(listUrl);
    expect(page.dialog.isOpen()).toBe(true);
    await TestBed.inject(Router).navigateByUrl('/requests/request-1');
    await page.settle();
    expect(currentUrl()).toBe('/requests/request-1');
    expect(page.dialog.isOpen()).toBe(false);
  });

  it('closes when Back leads to the same list with other choices', async () => {
    const router = TestBed.inject(Router);
    router.setUpLocationChangeListener();
    page.dialog.clickButton('Cancel');
    await page.settle();
    await router.navigateByUrl(`${listUrl}&size=50`);
    page.clickButton('New request');
    await page.settle();
    fillForm();
    TestBed.inject(Location).back();
    await vi.waitFor(() => expect(currentUrl()).toBe(listUrl));
    await page.settle();
    expect(page.confirm.ask).toHaveBeenCalledOnce();
    expect(page.dialog.isOpen()).toBe(false);
  });
});
