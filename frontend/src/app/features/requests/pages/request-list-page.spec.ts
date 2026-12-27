import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { environment } from '../../../../environments/environment';
import { StartupStore } from '../../../core/startup/startup.store';
import { ThemeService } from '../../../core/theme/theme.service';
import { RequestSummary } from '../data-access/request.models';
import { requestRoutes } from '../requests.routes';
import { buildRequest } from '../testing/request-fixtures';
import { startupData } from '../../../testing/startup-data';

describe('RequestListPage', () => {
  let harness: RouterTestingHarness;
  let server: HttpTestingController;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ThemeService, useValue: { use: vi.fn() } },
        provideRouter([{ path: 'requests', children: requestRoutes }]),
      ],
    });
    server = TestBed.inject(HttpTestingController);
    const loaded = TestBed.inject(StartupStore).load();
    server.expectOne(`${environment.apiUrl}/bootstrap`).flush(startupData);
    await loaded;
    harness = await RouterTestingHarness.create();
  });

  const nextRequest = () => server.expectOne(({ url }) => url === `${environment.apiUrl}/requests`);
  const answer = async (items: RequestSummary[], total = items.length, page = 1) => {
    nextRequest().flush({ items, total, page, pageSize: 20 });
    await harness.fixture.whenStable();
  };
  const text = () => harness.routeNativeElement!.textContent;
  const query = <T extends HTMLElement>(selector: string) =>
    harness.routeNativeElement!.querySelector<T>(selector)!;

  const choose = (label: string, value: string) => {
    const labels = [...harness.routeNativeElement!.querySelectorAll('app-pager label')];
    const found = labels.find(({ textContent }) => textContent.trim().startsWith(label + ' '))!;
    const select = found.querySelector('select')!;
    select.value = value;
    select.dispatchEvent(new Event('change'));
  };

  it('applies the saved preferences when opened without choices', async () => {
    await harness.navigateByUrl('/requests');
    expect(TestBed.inject(Router).url).toBe('/requests?category=category-1&sort=MOST_VOTED');
    const { params } = nextRequest().request;
    expect([params.get('categoryId'), params.get('sort')]).toEqual(['category-1', 'MOST_VOTED']);
  });

  it('shows the requests with their status, category and counts', async () => {
    await harness.navigateByUrl('/requests?sort=NEWEST');
    expect(text()).toContain('Loading requests');
    await answer([buildRequest({ isPinned: true })]);

    for (const part of ['1 request', 'Export reports', 'Pinned', 'New', 'Product', '1 vote']) {
      expect(text()).toContain(part);
    }
    expect(text()).toContain('0 comments');
    expect(query('app-request-item a').getAttribute('href')).toBe('/requests/request-1');
  });

  it('puts a changed filter in the address and returns to the first page', async () => {
    await harness.navigateByUrl('/requests?sort=NEWEST&page=2');
    await answer([buildRequest()], 21, 2);

    const status = harness.routeNativeElement!.querySelectorAll('select')[1];
    status.value = [...status.options].find(({ text }) => text.trim() === 'Done')!.value;
    status.dispatchEvent(new Event('change'));
    await harness.fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/requests?status=status-2&sort=NEWEST');
    await answer([]);
    expect(text()).toContain('No results');
    expect(text()).toContain('Clear filters');
  });

  it('searches after a short pause and keeps newer text', async () => {
    await harness.navigateByUrl('/requests?sort=NEWEST');
    await answer([buildRequest()]);
    const input = query<HTMLInputElement>('input');
    const type = (value: string) => {
      input.value = value;
      input.dispatchEvent(new Event('input'));
    };
    type('cs');
    type('csv');
    // The pause is over once the address changes. The user goes on typing before the answer.
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toContain('search=csv'));
    type('csv r');
    await harness.fixture.whenStable();

    expect(nextRequest().request.params.get('search')).toBe('csv');
    expect(input.value).toBe('csv r');
  });

  it('offers a retry after a failure', async () => {
    await harness.navigateByUrl('/requests?sort=NEWEST');
    nextRequest().flush(null, { status: 500, statusText: 'Failed' });
    await harness.fixture.whenStable();
    expect(text()).toContain('could not be loaded');

    query('app-load-failure button').click();
    await harness.fixture.whenStable();
    expect(text()).toContain('Trying again');
    await answer([buildRequest()]);
    expect(text()).toContain('Export reports');
  });

  it('links to the other pages', async () => {
    await harness.navigateByUrl('/requests?sort=NEWEST&page=2');
    await answer([buildRequest()], 41, 2);
    expect(text()).toContain('21–40 of 41');
    const links = [...harness.routeNativeElement!.querySelectorAll('app-pager a')];
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/requests?sort=NEWEST',
      '/requests?sort=NEWEST&page=3',
    ]);
  });

  it('opens a chosen page', async () => {
    await harness.navigateByUrl('/requests?sort=NEWEST');
    await answer([buildRequest()], 41);
    choose('Page', '3');
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/requests?sort=NEWEST&page=3');
    expect(nextRequest().request.params.get('page')).toBe('3');
  });

  it('changes how much a page shows, and stays at the same place', async () => {
    await harness.navigateByUrl('/requests?sort=NEWEST&page=3');
    await answer([buildRequest()], 60, 3);
    choose('Per page', '10');
    await harness.fixture.whenStable();
    // Item 41 was the first one shown.
    expect(TestBed.inject(Router).url).toBe('/requests?sort=NEWEST&page=5&size=10');
    expect(nextRequest().request.params.get('pageSize')).toBe('10');
  });

  it('explains an empty page and an empty list', async () => {
    await harness.navigateByUrl('/requests?sort=NEWEST&page=5');
    await answer([], 3, 5);
    expect(text()).toContain('This page is empty');

    await harness.navigateByUrl('/requests?sort=MOST_VOTED');
    await answer([]);
    expect(text()).toContain('No requests yet');
  });
});
