import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { RequestDetails } from '../data-access/request.models';
import { buildRequest } from '../testing/request-fixtures';
import { startupData } from '../../../testing/startup-data';
import { apiUrl, openRequests } from '../testing/open-requests';

describe('RequestPage', () => {
  const url = `${apiUrl}/request-1`;
  let page: Awaited<ReturnType<typeof openRequests>>;

  const open = async (voting = true) => {
    page = await openRequests('/requests/request-1', {
      settings: { ...startupData.settings, features: { voting } },
    });
  };
  const show = async (changes: Partial<RequestDetails> = {}) => {
    page.server
      .expectOne(url)
      .flush({ ...buildRequest(), description: 'Line 1\nLine 2', ...changes });
    await page.settle();
  };
  const settle = () => page.settle();
  const text = () => page.text();
  const voteButton = () => page.query<HTMLButtonElement>('app-vote-control button');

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
    page.server
      .expectOne(url)
      .flush({ status, code, message: '' }, { status, statusText: 'Failed' });
    await settle();
    expect(text()).toContain('Request not found');
  });

  it('offers a retry after a failure', async () => {
    await open();
    page.server.expectOne(url).flush(null, { status: 502, statusText: 'Failed' });
    await settle();
    page.clickButton('Try again');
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

    const vote = page.server.expectOne(`${url}/vote`);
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
    page.server.expectOne(`${url}/vote`).flush(null, { status: 403, statusText: 'Forbidden' });
    await settle();
    expect(text()).toContain('1 vote');
    expect(text()).not.toContain('including yours');
  });

  it('allows only withdrawing while voting is off', async () => {
    await open(false);
    await show({ hasVoted: true });
    expect(text()).toContain('Voting is switched off');
    voteButton()!.click();
    const withdraw = page.server.expectOne(`${url}/vote`);
    expect(withdraw.request.method).toBe('DELETE');
    withdraw.flush({ voteCount: 0, hasVoted: false });
    await settle();
    expect(voteButton()).toBeNull();
    expect(text()).toContain('0 votes');
  });

  const own = { author: { id: 'user-1', displayName: 'Demo User', avatarUrl: null } };

  it('offers changes only to the author', async () => {
    await open();
    await show();
    expect(page.query('a[href$="/edit"]')).toBeNull();
    expect(text()).not.toContain('Delete');
  });

  it('deletes the request after a confirmation', async () => {
    await open();
    await show(own);
    page.confirm.ask.mockResolvedValueOnce(false);
    page.clickButton('Delete');
    await settle();
    page.server.expectNone({ method: 'DELETE', url });

    page.clickButton('Delete');
    await settle();
    page.server.expectOne({ method: 'DELETE', url }).flush(null, { status: 204, statusText: '' });
    await settle();
    expect(page.notifications.success).toHaveBeenCalledWith('Your request was deleted.');
    expect(TestBed.inject(Router).url).toContain('/requests?');
  });

  describe('for admins', () => {
    const adminUrl = apiUrl.replace('/requests', '/admin/requests/request-1');
    const openAsAdmin = async () => {
      page = await openRequests('/requests/request-1', {
        user: { ...startupData.user, isAdmin: true },
      });
      await show();
    };

    it('hides the tools from others', async () => {
      await open();
      await show(own);
      expect(page.query('app-request-triage')).toBeNull();
    });

    it('changes the status only when asked to', async () => {
      await openAsAdmin();
      page.clickButton('Save status');
      page.server.expectNone(adminUrl);

      const select = page.query<HTMLSelectElement>('app-request-triage select')!;
      select.selectedIndex = 1;
      select.dispatchEvent(new Event('change'));
      page.server.expectNone(adminUrl);
      page.clickButton('Save status');
      const change = page.server.expectOne({ method: 'PATCH', url: adminUrl });
      expect(change.request.body).toEqual({ statusId: 'status-2' });
      change.flush({ id: 'request-1', statusId: 'status-2', isPinned: false, updatedAt: '' });
      await settle();
      expect(page.query('app-status-badge')!.textContent).toContain('Done');
      expect(page.notifications.success).toHaveBeenCalledWith('The status was changed.');
    });

    it('explains a status that was retired in the meantime', async () => {
      await openAsAdmin();
      const select = page.query<HTMLSelectElement>('app-request-triage select')!;
      select.selectedIndex = 1;
      select.dispatchEvent(new Event('change'));
      page.clickButton('Save status');
      const errors = [{ field: 'statusId', message: 'Choose an active status.' }];
      page.server
        .expectOne(adminUrl)
        .flush(
          { status: 400, code: 'VALIDATION_FAILED', message: '', errors },
          { status: 400, statusText: 'Bad Request' },
        );
      await settle();
      expect(text()).toContain('Choose an active status.');
      expect(page.query('app-status-badge')!.textContent).toContain('New');
    });

    it('pins the request', async () => {
      await openAsAdmin();
      page.clickButton('Pin request');
      const change = page.server.expectOne(adminUrl);
      expect(change.request.body).toEqual({ isPinned: true });
      change.flush({ id: 'request-1', statusId: 'status-1', isPinned: true, updatedAt: '' });
      await settle();
      expect(text()).toContain('Unpin request');
    });

    it('deletes the request of another person', async () => {
      await openAsAdmin();
      expect(page.query('a[href$="/edit"]')).toBeNull();
      page.clickButton('Delete');
      await settle();
      page.server
        .expectOne({ method: 'DELETE', url: adminUrl })
        .flush(null, { status: 204, statusText: '' });
      await settle();
      expect(page.notifications.success).toHaveBeenCalledWith('The request was deleted.');
    });
  });

  it('stays open when the request cannot be deleted', async () => {
    await open();
    await show(own);
    page.clickButton('Delete');
    await settle();
    page.server.expectOne({ method: 'DELETE', url }).flush(null, { status: 500, statusText: 'X' });
    await settle();
    expect(text()).toContain('Export reports');
    expect(page.notifications.success).not.toHaveBeenCalled();
  });
});
