import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { environment } from '../../../../environments/environment';
import { StartupStore } from '../../../core/startup/startup.store';
import { ThemeService } from '../../../core/theme/theme.service';
import { RequestDetails } from '../data-access/request.models';
import { requestRoutes } from '../requests.routes';
import { buildRequest, startupData } from '../testing/request-fixtures';

describe('RequestPage', () => {
  const url = `${environment.apiUrl}/requests/request-1`;
  let harness: RouterTestingHarness;
  let server: HttpTestingController;

  const open = async (voting = true) => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ThemeService, useValue: { use: vi.fn() } },
        provideRouter([{ path: 'requests', children: requestRoutes }], withComponentInputBinding()),
      ],
    });
    server = TestBed.inject(HttpTestingController);
    const loaded = TestBed.inject(StartupStore).load();
    server
      .expectOne(`${environment.apiUrl}/bootstrap`)
      .flush({ ...startupData, settings: { ...startupData.settings, features: { voting } } });
    await loaded;
    harness = await RouterTestingHarness.create('/requests/request-1');
  };
  const show = async (changes: Partial<RequestDetails> = {}) => {
    server.expectOne(url).flush({ ...buildRequest(), description: 'Line 1\nLine 2', ...changes });
    await settle();
  };
  /** The store continues after a promise, which Angular does not wait for. */
  const settle = async () => {
    await new Promise((resolve) => setTimeout(resolve));
    await harness.fixture.whenStable();
  };
  const text = () => harness.routeNativeElement!.textContent;
  const voteButton = () =>
    harness.routeNativeElement!.querySelector<HTMLButtonElement>('app-vote-control button');

  it('shows the request and uses its title for the page', async () => {
    await open();
    expect(text()).toContain('Loading the request');
    await show();
    for (const part of ['Export reports', 'Line 1\nLine 2', 'New', 'Product', 'Other User']) {
      expect(text()).toContain(part);
    }
    expect(TestBed.inject(Title).getTitle()).toBe('Export reports · FeedbackHub');
  });

  it.each([
    [404, 'NOT_FOUND'],
    [400, 'BAD_REQUEST'],
  ])('explains a missing request (%i)', async (status, code) => {
    await open();
    server.expectOne(url).flush({ status, code, message: '' }, { status, statusText: 'Failed' });
    await settle();
    expect(text()).toContain('Request not found');
  });

  it('offers a retry after a failure', async () => {
    await open();
    server.expectOne(url).flush(null, { status: 502, statusText: 'Failed' });
    await settle();
    harness.routeNativeElement!.querySelector<HTMLElement>('app-load-failure button')!.click();
    await settle();
    expect(text()).toContain('Trying again');
    await show();
    expect(text()).toContain('Export reports');
  });

  it('shows a vote at once and then the real count', async () => {
    await open();
    await show();
    voteButton()!.click();
    voteButton()!.click();
    await settle();
    expect(text()).toContain('2 votes, including yours');

    const vote = server.expectOne(`${url}/vote`);
    expect(vote.request.method).toBe('PUT');
    vote.flush({ voteCount: 5, hasVoted: true });
    await settle();
    expect(text()).toContain('5 votes, including yours');
    expect(voteButton()!.textContent).toContain('Withdraw vote');
  });

  it('undoes a vote that the API refuses', async () => {
    await open();
    await show();
    voteButton()!.click();
    server.expectOne(`${url}/vote`).flush(null, { status: 403, statusText: 'Forbidden' });
    await settle();
    expect(text()).toContain('1 vote');
    expect(text()).not.toContain('including yours');
  });

  it('allows only withdrawing while voting is off', async () => {
    await open(false);
    await show({ hasVoted: true });
    expect(text()).toContain('Voting is switched off');
    voteButton()!.click();
    const withdraw = server.expectOne(`${url}/vote`);
    expect(withdraw.request.method).toBe('DELETE');
    withdraw.flush({ voteCount: 0, hasVoted: false });
    await settle();
    expect(voteButton()).toBeNull();
    expect(text()).toContain('0 votes');
  });
});
