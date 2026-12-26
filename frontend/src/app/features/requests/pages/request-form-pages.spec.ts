import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RequestDetails } from '../data-access/request.models';
import { apiUrl, openRequests } from '../testing/open-requests';
import { buildRequest } from '../testing/request-fixtures';

describe('Request form pages', () => {
  const own: RequestDetails = {
    ...buildRequest({
      categoryId: 'category-2',
      author: { id: 'user-1', displayName: 'Demo User', avatarUrl: null },
    }),
    description: 'By hand every week.',
  };
  const currentUrl = () => TestBed.inject(Router).url;

  async function openFilledForm() {
    const page = await openRequests('/requests/new');
    page.fill('input', 'Export reports');
    page.fill('textarea', 'By hand every week.');
    const select = page.query<HTMLSelectElement>('select')!;
    page.fill('select', select.options[1].value);
    return page;
  }

  it('sends a new request once and opens it', async () => {
    const page = await openFilledForm();
    page.clickButton('Send request');
    page.clickButton('Send request');
    const sent = page.server.expectOne({ method: 'POST', url: apiUrl });
    expect(sent.request.body).toEqual({
      title: 'Export reports',
      description: 'By hand every week.',
      categoryId: 'category-1',
    });
    sent.flush(own);
    await page.settle();
    expect(currentUrl()).toBe('/requests/request-1');
    expect(page.confirm.ask).not.toHaveBeenCalled();
    expect(page.notifications.success).toHaveBeenCalledWith('Your request was sent.');
  });

  it('offers only active categories for a new request', async () => {
    const page = await openRequests('/requests/new');
    expect(page.query('select')!.textContent).toContain('Product');
    expect(page.query('select')!.textContent).not.toContain('Office');
  });

  it('sends nothing while the form is incomplete', async () => {
    const page = await openRequests('/requests/new');
    page.clickButton('Send request');
    await page.settle();
    page.server.expectNone(apiUrl);
    expect(page.text()).toContain('Title is required.');
  });

  it('shows errors from the API and keeps the text', async () => {
    const page = await openFilledForm();
    page.clickButton('Send request');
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
    expect(page.text()).toContain('Enter a title.');
    expect(page.notifications.error).toHaveBeenCalledWith('Something else.');
    expect(page.query<HTMLInputElement>('input')!.value).toBe('Export reports');
  });

  it('asks before leaving with unsaved text', async () => {
    const page = await openFilledForm();
    page.confirm.ask.mockResolvedValueOnce(false);
    await TestBed.inject(Router).navigateByUrl('/requests?sort=NEWEST');
    expect(currentUrl()).toBe('/requests/new');
    await TestBed.inject(Router).navigateByUrl('/requests?sort=NEWEST');
    expect(currentUrl()).toBe('/requests?sort=NEWEST');
  });

  it('edits a request and may keep its retired category', async () => {
    const page = await openRequests('/requests/request-1/edit');
    page.server.expectOne(`${apiUrl}/request-1`).flush(own);
    await page.settle();
    expect(page.query('select')!.textContent).toContain('Office');
    page.fill('input', 'Export all reports');
    page.clickButton('Save changes');
    const saved = page.server.expectOne({ method: 'PATCH', url: `${apiUrl}/request-1` });
    expect(saved.request.body).toEqual({
      title: 'Export all reports',
      description: 'By hand every week.',
      categoryId: 'category-2',
    });
    saved.flush(own);
    await page.settle();
    expect(currentUrl()).toBe('/requests/request-1');
  });

  it("does not offer a form for someone else's request", async () => {
    const page = await openRequests('/requests/request-1/edit');
    page.server.expectOne(`${apiUrl}/request-1`).flush({ ...buildRequest(), description: 'Text' });
    await page.settle();
    expect(page.text()).toContain('You can change only your own requests.');
    expect(page.query('form')).toBeNull();
  });
});
