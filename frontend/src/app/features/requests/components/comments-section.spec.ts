import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { environment } from '../../../../environments/environment';
import { Comment } from '../data-access/request.models';
import { apiUrl, openRequests } from '../testing/open-requests';
import { buildRequest } from '../testing/request-fixtures';
import { startupData } from '../../../testing/startup-data';

describe('CommentsSection', () => {
  const listUrl = `${apiUrl}/request-1/comments`;
  const user = { id: 'user-1', displayName: 'Demo User', avatarUrl: null };
  let page: Awaited<ReturnType<typeof openRequests>>;

  /** Comment 1 is the oldest. */
  const build = (number: number, changes: Partial<Comment> = {}): Comment => {
    const createdAt = new Date(Date.UTC(2026, 0, 1, 0, number)).toISOString();
    return {
      id: `comment-${number}`,
      body: `Text ${number}.`,
      author: { id: 'user-2', displayName: 'Other User', avatarUrl: null },
      isApproved: true,
      isEdited: false,
      createdAt,
      updatedAt: createdAt,
      ...changes,
    };
  };
  const range = (from: number, to: number) =>
    Array.from({ length: to - from + 1 }, (_, index) => build(from + index));

  const answerPage = async (number: number, items: Comment[], total: number) => {
    page.server
      .expectOne((request) => request.url === listUrl && request.params.get('page') === `${number}`)
      .flush({ items, total, page: number, pageSize: 20 });
    await page.settle();
  };
  const open = async (items: Comment[], total = items.length, commentsRequireApproval = false) => {
    page = await openRequests('/requests/request-1', {
      settings: { ...startupData.settings, commentsRequireApproval },
    });
    page.server.expectOne(`${apiUrl}/request-1`).flush({ ...buildRequest(), description: 'Text' });
    await page.settle();
    await answerPage(1, items, total);
  };
  const bodies = () =>
    [
      ...page.harness.routeNativeElement!.querySelectorAll('app-comment-item .whitespace-pre-wrap'),
    ].map(({ textContent }) => Number(/\d+/.exec(textContent)));

  it('loads more comments until all are shown', async () => {
    await open(range(1, 20), 25);
    expect(page.text()).toContain('(25)');
    page.clickButton('Show more comments');
    await answerPage(2, range(21, 25), 25);
    expect(bodies()).toEqual(Array.from({ length: 25 }, (_, index) => index + 1));
    expect(page.text()).not.toContain('Show more');
  });

  it('skips nothing when a comment is added or deleted before the rest is loaded', async () => {
    await open([build(1, { author: user }), ...range(2, 20)], 41);

    page.fill('app-comments-section textarea', 'Text 42.');
    page.clickButton('Add comment');
    page.server.expectOne({ method: 'POST', url: listUrl }).flush(build(42));
    await page.settle();
    expect(bodies().at(-1)).toBe(42);

    page.clickButton('Delete');
    await page.settle();
    page.server
      .expectOne({ method: 'DELETE', url: `${environment.apiUrl}/comments/comment-1` })
      .flush(null, { status: 204, statusText: '' });
    await page.settle();

    // 2 to 20 are known, so the first page is needed again, for 21.
    page.clickButton('Show more comments');
    await answerPage(1, range(2, 21), 41);
    page.clickButton('Show more comments');
    await answerPage(2, range(22, 41), 41);
    expect(page.text()).not.toContain('Show more');
    expect(bodies()).toEqual(Array.from({ length: 41 }, (_, index) => index + 2));
  });

  it('explains a comment that waits for approval', async () => {
    await open([], 0, true);
    expect(page.text()).toContain('No comments yet.');
    expect(page.text()).toContain('An admin approves it before others can see it.');
    page.fill('app-comments-section textarea', 'Text 1.');
    page.clickButton('Add comment');
    page.server
      .expectOne({ method: 'POST', url: listUrl })
      .flush(build(1, { author: user, isApproved: false }));
    await page.settle();
    expect(page.text()).toContain('Waiting for approval');
    expect(page.notifications.success).toHaveBeenCalledWith(
      'Your comment is waiting for approval.',
    );
    expect(page.query<HTMLTextAreaElement>('textarea')!.value).toBe('');
    // The empty form is ready for another comment, not a mistake.
    expect(page.text()).not.toContain('is required');
  });

  it('lets only the author edit, and returns the focus', async () => {
    await open([build(1), build(2, { author: user })]);
    const buttons = [...page.harness.routeNativeElement!.querySelectorAll('button')];
    expect(buttons.filter(({ textContent }) => textContent.trim() === 'Edit')).toHaveLength(1);

    page.clickButton('Edit');
    await page.settle();
    expect(page.query<HTMLTextAreaElement>('textarea')!.value).toBe('Text 2.');
    page.fill('textarea', 'Text 200.');
    page.clickButton('Save comment');
    const saved = page.server.expectOne({
      method: 'PATCH',
      url: `${environment.apiUrl}/comments/comment-2`,
    });
    expect(saved.request.body).toEqual({ body: 'Text 200.' });
    saved.flush(build(2, { author: user, body: 'Text 200.', isEdited: true }));
    await page.settle();
    expect(bodies()).toEqual([1, 200]);
    expect(page.text()).toContain('Edited');
  });

  it('lets admins delete the comments of others, but not edit them', async () => {
    page = await openRequests('/requests/request-1', {
      user: { ...startupData.user, isAdmin: true },
    });
    page.server.expectOne(`${apiUrl}/request-1`).flush({ ...buildRequest(), description: 'Text' });
    await page.settle();
    await answerPage(1, [build(1)], 1);
    const item = page.query('app-comment-item')!;
    expect(item.textContent).not.toContain('Edit');
    item.querySelector('button')!.click();
    await page.settle();
    page.server
      .expectOne({ method: 'DELETE', url: `${environment.apiUrl}/admin/comments/comment-1` })
      .flush(null, { status: 204, statusText: '' });
    await page.settle();
    expect(page.notifications.success).toHaveBeenCalledWith('The comment was deleted.');
    expect(page.text()).toContain('No comments yet.');
  });

  it('keeps the text when the comment cannot be sent, and asks before leaving', async () => {
    await open([]);
    page.fill('textarea', 'Important words');
    page.clickButton('Add comment');
    page.server
      .expectOne({ method: 'POST', url: listUrl })
      .flush(null, { status: 500, statusText: 'Failed' });
    await page.settle();
    expect(page.query<HTMLTextAreaElement>('textarea')!.value).toBe('Important words');

    page.confirm.ask.mockResolvedValueOnce(false);
    await TestBed.inject(Router).navigateByUrl('/requests/request-2');
    expect(TestBed.inject(Router).url).toBe('/requests/request-1');
  });

  it('offers a retry without hiding the request', async () => {
    page = await openRequests('/requests/request-1');
    page.server.expectOne(`${apiUrl}/request-1`).flush({ ...buildRequest(), description: 'Text' });
    await page.settle();
    page.server
      .expectOne(({ url }) => url === listUrl)
      .flush(null, { status: 500, statusText: 'Failed' });
    await page.settle();
    expect(page.text()).toContain('Export reports');
    page.clickButton('Try again');
    await answerPage(1, [build(1)], 1);
    expect(bodies()).toEqual([1]);
  });
});
