import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { environment } from '../../../../environments/environment';
import { StartupStore } from '../../../core/startup/startup.store';
import { startupData } from '../../../testing/startup-data';
import { openAdmin } from '../testing/open-admin';

describe('TaxonomyPage', () => {
  const url = `${environment.apiUrl}/admin`;
  const [firstStatus, secondStatus] = startupData.taxonomy.statuses;
  let page: Awaited<ReturnType<typeof openAdmin>>;

  const names = () =>
    [...page.harness.routeNativeElement!.querySelectorAll('app-taxonomy-row span.font-medium')].map(
      ({ textContent }) => textContent,
    );
  const clickLabel = (label: string) =>
    page.query<HTMLButtonElement>(`button[aria-label="${label}"]`)!.click();
  /** The menu opens outside the page. */
  const choose = async (name: string, action: string) => {
    clickLabel(`More actions for ${name}`);
    await page.settle();
    const items = document.querySelectorAll<HTMLElement>('[role=menuitem]');
    [...items].find(({ textContent }) => textContent.trim() === action)!.click();
    await page.settle();
  };
  const refuse = (path: string, code: string, status = 409) =>
    page.server
      .expectOne(`${url}/${path}`)
      .flush({ status, code, message: 'The reason.' }, { status, statusText: 'Failed' });

  it('adds a category that the whole app can use at once', async () => {
    page = await openAdmin('/admin/categories');
    expect(names()).toEqual(['Product', 'Office']);
    expect(page.query('input[type=color]')).toBeNull();
    page.fill('input', 'Website');
    page.clickButton('Add category');
    const creation = page.server.expectOne({ method: 'POST', url: `${url}/categories` });
    expect(creation.request.body).toEqual({ name: 'Website' });
    creation.flush({ id: 'category-3', name: 'Website', isActive: true });
    await page.settle();
    expect(names()).toEqual(['Product', 'Office', 'Website']);
    expect(TestBed.inject(StartupStore).findCategory('category-3')?.name).toBe('Website');
    expect(page.query<HTMLInputElement>('input')!.value).toBe('');
  });

  it('shows next to the field that a name is taken', async () => {
    page = await openAdmin('/admin/categories');
    page.fill('input', 'Product');
    page.clickButton('Add category');
    page.server.expectOne(`${url}/categories`).flush(
      {
        status: 409,
        code: 'NAME_ALREADY_USED',
        message: 'Used.',
        errors: [{ field: 'name', message: 'This name is already used.' }],
      },
      { status: 409, statusText: 'Conflict' },
    );
    await page.settle();
    expect(page.text()).toContain('This name is already used.');
    page.confirm.ask.mockResolvedValueOnce(false);
    await TestBed.inject(Router).navigateByUrl('/admin/statuses');
    expect(TestBed.inject(Router).url).toBe('/admin/categories');
  });

  it('edits the name and color of a status, and returns the focus', async () => {
    page = await openAdmin('/admin/statuses');
    await choose('Done', 'Edit');
    page.fill('ol input', 'Finished');
    page.clickButton('Save');
    const change = page.server.expectOne({ method: 'PATCH', url: `${url}/statuses/status-2` });
    expect(change.request.body).toEqual({ name: 'Finished', color: '#16a34a' });
    change.flush({ ...secondStatus, name: 'Finished' });
    await page.settle();
    expect(names()).toEqual(['New', 'Finished']);
    expect(document.activeElement?.ariaLabel).toBe('More actions for Finished');
  });

  it('retires and restores', async () => {
    page = await openAdmin('/admin/statuses');
    await choose('Done', 'Retire');
    const change = page.server.expectOne(`${url}/statuses/status-2`);
    expect(change.request.body).toEqual({ isActive: false });
    change.flush({ ...secondStatus, isActive: false });
    await page.settle();
    expect(page.query('ol li:last-child')!.textContent).toContain('Retired');
    await choose('Done', 'Restore');
    expect(page.server.expectOne(`${url}/statuses/status-2`).request.body).toEqual({
      isActive: true,
    });
  });

  it('moves an item, keeps the focus and says where it is', async () => {
    page = await openAdmin('/admin/statuses');
    clickLabel('Move New up');
    clickLabel('Move New down');
    const order = page.server.expectOne(`${url}/statuses/order`);
    expect(order.request.body).toEqual({ ids: ['status-2', 'status-1'] });
    order.flush([secondStatus, firstStatus]);
    await page.settle();
    expect(names()).toEqual(['Done', 'New']);
    expect(document.activeElement?.ariaLabel).toBe('Move New down');
    expect(page.text()).toContain('New is now 2 of 2.');
  });

  it('loads the list again when another admin changed it', async () => {
    page = await openAdmin('/admin/statuses');
    clickLabel('Move New down');
    refuse('statuses/order', 'LIST_OUTDATED');
    await page.settle();
    page.server.expectOne(`${environment.apiUrl}/bootstrap`).flush({
      ...startupData,
      taxonomy: { ...startupData.taxonomy, statuses: [secondStatus] },
    });
    await page.settle();
    expect(names()).toEqual(['Done']);
  });

  it('changes the default status, which then cannot be retired', async () => {
    page = await openAdmin('/admin/statuses');
    await choose('Done', 'Make default');
    page.server
      .expectOne({ method: 'PUT', url: `${url}/statuses/status-2/default` })
      .flush({ ...secondStatus, isDefault: true });
    await page.settle();
    expect(page.query('ol li:first-child')!.textContent).not.toContain('Default');
    clickLabel('More actions for Done');
    await page.settle();
    const items = [...document.querySelectorAll('[role=menuitem]')];
    expect(items.map(({ textContent }) => textContent.trim())).toEqual(['Edit']);
  });

  it('keeps a category that is still used', async () => {
    page = await openAdmin('/admin/categories');
    page.confirm.ask.mockResolvedValueOnce(false);
    await choose('Office', 'Delete');
    page.server.expectNone(`${url}/categories/category-2`);
    await choose('Office', 'Delete');
    refuse('categories/category-2', 'IN_USE');
    await page.settle();
    expect(names()).toEqual(['Product', 'Office']);
  });

  it('deletes an unused category', async () => {
    page = await openAdmin('/admin/categories');
    await choose('Office', 'Delete');
    page.server
      .expectOne({ method: 'DELETE', url: `${url}/categories/category-2` })
      .flush(null, { status: 204, statusText: '' });
    await page.settle();
    expect(names()).toEqual(['Product']);
    expect(document.activeElement?.textContent.trim()).toBe('Categories');
  });
});
