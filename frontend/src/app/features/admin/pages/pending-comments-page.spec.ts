import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { environment } from '../../../../environments/environment';
import { startupData } from '../../../testing/startup-data';
import { PendingComment } from '../data-access/moderation.api';
import { openAdmin } from '../testing/open-admin';

describe('PendingCommentsPage', () => {
  const url = `${environment.apiUrl}/admin/comments`;
  const comment: PendingComment = {
    id: 'comment-1',
    body: 'Please add this.',
    author: { id: 'user-2', displayName: 'Other User', avatarUrl: null },
    request: { id: 'request-1', title: 'Export reports' },
    createdAt: '2026-01-02T10:00:00.000Z',
    updatedAt: '2026-01-02T11:00:00.000Z',
  };
  let page: Awaited<ReturnType<typeof openAdmin>>;

  const answer = async (items: PendingComment[], total = items.length, number = 1) => {
    page.server
      .expectOne(
        (request) => request.url === `${url}/pending` && request.params.get('page') === `${number}`,
      )
      .flush({ items, total, page: number, pageSize: 20 });
    await page.settle();
  };

  it('is the first admin page', async () => {
    page = await openAdmin('/admin');
    await answer([comment]);
    expect(TestBed.inject(Router).url).toBe('/admin/comments');
    for (const part of ['1 comment', 'Please add this.', 'Other User', 'Export reports']) {
      expect(page.text()).toContain(part);
    }
  });

  it('approves the version that was read, and loads the list again', async () => {
    page = await openAdmin('/admin/comments');
    await answer([comment]);
    page.clickButton('Approve');
    page.clickButton('Approve');
    const approval = page.server.expectOne(`${url}/comment-1/approval`);
    expect(approval.request.method).toBe('PUT');
    expect(approval.request.body).toEqual({ updatedAt: comment.updatedAt });
    approval.flush(null, { status: 204, statusText: '' });
    await page.settle();
    await answer([]);
    expect(page.notifications.success).toHaveBeenCalledWith('The comment was approved.');
    expect(page.text()).toContain('Nothing to approve');
  });

  it('shows the new text when the author changed the comment', async () => {
    page = await openAdmin('/admin/comments');
    await answer([comment]);
    page.clickButton('Approve');
    page.server
      .expectOne(`${url}/comment-1/approval`)
      .flush(
        { status: 409, code: 'COMMENT_CHANGED', message: 'Changed.' },
        { status: 409, statusText: 'Conflict' },
      );
    await page.settle();
    await answer([{ ...comment, body: 'Another text.' }]);
    expect(page.text()).toContain('Another text.');
    expect(page.notifications.success).not.toHaveBeenCalled();
  });

  it('deletes only after a confirmation', async () => {
    page = await openAdmin('/admin/comments');
    await answer([comment]);
    page.confirm.ask.mockResolvedValueOnce(false);
    page.clickButton('Delete');
    await page.settle();
    page.server.expectNone(`${url}/comment-1`);

    page.clickButton('Delete');
    await page.settle();
    page.server
      .expectOne({ method: 'DELETE', url: `${url}/comment-1` })
      .flush(null, { status: 204, statusText: '' });
    await page.settle();
    await answer([]);
    expect(page.notifications.success).toHaveBeenCalledWith('The comment was deleted.');
  });

  it('goes back a page when the last one becomes empty', async () => {
    page = await openAdmin('/admin/comments?page=2');
    await answer([], 20, 2);
    expect(TestBed.inject(Router).url).toBe('/admin/comments');
    await answer([comment], 20);
    expect(page.text()).toContain('20 comments');
  });

  it('explains why nothing is waiting', async () => {
    page = await openAdmin('/admin/comments', {
      settings: { ...startupData.settings, commentsRequireApproval: false },
    });
    await answer([]);
    expect(page.text()).toContain('New comments are published at once.');
  });

  it('offers a retry after a failure', async () => {
    page = await openAdmin('/admin/comments');
    page.server
      .expectOne((request) => request.url === `${url}/pending`)
      .flush(null, { status: 502, statusText: 'Failed' });
    await page.settle();
    page.clickButton('Try again');
    await answer([comment]);
    expect(page.text()).toContain('Please add this.');
  });
});
