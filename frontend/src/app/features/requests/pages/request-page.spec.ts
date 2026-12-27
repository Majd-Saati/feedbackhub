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
    for (const action of ['Edit', 'Status and pin', 'Delete']) {
      expect(text()).not.toContain(action);
    }
  });

  it('edits the request and may keep its retired category', async () => {
    await open();
    await show({ ...own, categoryId: 'category-2' });
    page.clickButton('Edit');
    await settle();
    expect(page.dialog.text()).toContain('Office');
    page.dialog.fill('input', 'Export all reports');
    page.dialog.clickButton('Save changes');
    const saved = page.server.expectOne({ method: 'PATCH', url });
    expect(saved.request.body).toEqual({
      title: 'Export all reports',
      description: 'Line 1\nLine 2',
      categoryId: 'category-2',
    });
    saved.flush({ ...buildRequest(own), title: 'Export all reports', description: 'Text' });
    await settle();
    expect(page.dialog.isOpen()).toBe(false);
    expect(page.query('h1')!.textContent).toBe('Export all reports');
  });

  it('leads an old link for editing to the request', async () => {
    page = await openRequests('/requests/request-1/edit');
    await show();
    expect(TestBed.inject(Router).url).toBe('/requests/request-1');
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

    const chooseDone = () => {
      const select = document.querySelector<HTMLSelectElement>('app-triage-dialog select')!;
      select.selectedIndex = 1;
      select.dispatchEvent(new Event('change'));
    };
    const openTriage = async () => {
      page.clickButton('Status and pin');
      await settle();
    };

    it('changes the status and the pin together', async () => {
      await openAsAdmin();
      await openTriage();
      chooseDone();
      document.querySelector<HTMLElement>('app-triage-dialog [role=checkbox]')!.click();
      await settle();
      page.dialog.clickButton('Save changes');
      const change = page.server.expectOne({ method: 'PATCH', url: adminUrl });
      expect(change.request.body).toEqual({ statusId: 'status-2', isPinned: true });
      change.flush({ id: 'request-1', statusId: 'status-2', isPinned: true, updatedAt: '' });
      await settle();
      expect(page.dialog.isOpen()).toBe(false);
      expect(page.query('app-status-badge')!.textContent).toContain('Done');
      expect(text()).toContain('Pinned');
      expect(page.notifications.success).toHaveBeenCalledWith('The request was updated.');
    });

    it('sends only what changed, and nothing without a change', async () => {
      await openAsAdmin();
      await openTriage();
      page.dialog.clickButton('Save changes');
      await settle();
      page.server.expectNone(adminUrl);
      expect(page.dialog.isOpen()).toBe(false);

      await openTriage();
      chooseDone();
      page.dialog.clickButton('Save changes');
      expect(page.server.expectOne(adminUrl).request.body).toEqual({ statusId: 'status-2' });
    });

    it('explains a status that was retired in the meantime', async () => {
      await openAsAdmin();
      await openTriage();
      chooseDone();
      page.dialog.clickButton('Save changes');
      const errors = [{ field: 'statusId', message: 'Choose an active status.' }];
      page.server
        .expectOne(adminUrl)
        .flush(
          { status: 400, code: 'VALIDATION_FAILED', message: '', errors },
          { status: 400, statusText: 'Bad Request' },
        );
      await settle();
      expect(page.dialog.text()).toContain('Choose an active status.');
      expect(page.query('app-status-badge')!.textContent).toContain('New');
    });

    it('deletes the request of another person', async () => {
      await openAsAdmin();
      expect(text()).not.toContain('Edit');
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
