import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { environment } from '../../../../environments/environment';
import { openPage } from '../../../testing/open-page';
import { RequestSummary } from '../data-access/request.models';
import { ownRequestRoutes, requestRoutes } from '../requests.routes';
import { buildRequest } from '../testing/request-fixtures';

describe('My requests', () => {
  const ownUrl = `${environment.apiUrl}/users/me/requests`;
  const routes = [
    { path: 'my-requests', children: ownRequestRoutes },
    { path: 'requests', children: requestRoutes },
  ];

  const open = async (path: string, items: RequestSummary[]) => {
    const page = await openPage(routes, path);
    const { request } = answerList(page, ownUrl, items);
    await page.settle();
    return { ...page, request };
  };

  const answerList = (
    { server }: Pick<Awaited<ReturnType<typeof openPage>>, 'server'>,
    address: string,
    items: RequestSummary[],
  ) => {
    const list = server.expectOne(({ url }) => url === address);
    list.flush({ items, total: items.length, page: 1, pageSize: 20 });
    return list;
  };

  it('asks for the own requests, without the saved filters', async () => {
    const { request, text, query } = await open('/my-requests', [buildRequest()]);
    expect(request.params.keys()).toEqual(['sort', 'page', 'pageSize']);
    expect(query('h1')!.textContent.trim()).toBe('My requests');
    expect(text()).toContain('Export reports');
    // It would be the same name on every request.
    expect(text()).not.toContain('Other User');
  });

  it('keeps the filters in its own address', async () => {
    const page = await open('/my-requests', [buildRequest()]);
    const category = page.harness.routeNativeElement!.querySelector('select')!;
    category.value = [...category.options].find(({ text }) => text.trim() === 'Product')!.value;
    category.dispatchEvent(new Event('change'));
    await page.settle();
    expect(TestBed.inject(Router).url).toBe('/my-requests?category=category-1&sort=NEWEST');
    answerList(page, ownUrl, []);
  });

  it('explains an empty list', async () => {
    const { text } = await open('/my-requests', []);
    expect(text()).toContain('You have not sent any requests yet');
  });

  it('is where a request leads back to', async () => {
    const page = await open('/my-requests?sort=MOST_VOTED', [buildRequest()]);
    await page.harness.navigateByUrl('/requests/request-1');
    const back = page.query<HTMLAnchorElement>('a')!;
    expect(back.textContent.trim()).toBe('Back to my requests');
    expect(back.getAttribute('href')).toBe('/my-requests?sort=MOST_VOTED');
  });

  it('never shows the results of the other list', async () => {
    const page = await open('/my-requests?sort=NEWEST', [buildRequest()]);
    await page.harness.navigateByUrl('/requests?sort=NEWEST');
    expect(page.text()).not.toContain('Export reports');
    answerList(page, `${environment.apiUrl}/requests`, []);
  });
});
