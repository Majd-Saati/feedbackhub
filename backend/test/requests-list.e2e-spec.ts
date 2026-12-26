import { randomUUID } from 'node:crypto';
import request from 'supertest';
import type { Prisma } from '../src/generated/prisma/client';
import { createTestApp } from './support/test-app';
import type { TestApp } from './support/test-app';

const PATH = '/api/requests';

interface Page {
  items: { id: string; title: string }[];
  total: number;
}

describe('Request list', () => {
  let testApp: TestApp;
  let prisma: TestApp['prisma'];
  let token: string;
  let viewerId: string;
  let bug: string;
  let feature: string;
  let newStatus: string;
  let done: string;

  beforeAll(async () => {
    testApp = await createTestApp('requests-list-e2e.test');
    prisma = testApp.prisma;
  });

  beforeEach(async () => {
    const claims = testApp.newClaims();
    token = await testApp.tokens.issue(claims);
    const response = await testApp.get('/api/users/me', token).expect(200);
    viewerId = (response.body as { id: string }).id;
    [bug, feature] = await Promise.all(
      ['Bug', 'Feature'].map(testApp.addCategory),
    );
    [newStatus, done] = await Promise.all(
      ['New', 'Done'].map((name) => testApp.addStatus(name)),
    );
  });

  afterEach(() => testApp.reset());
  afterAll(() => testApp.app.close());

  const add = (
    title: string,
    data: Partial<Prisma.FeedbackRequestUncheckedCreateInput> = {},
  ) =>
    prisma.feedbackRequest.create({
      data: {
        title,
        description: 'Some details',
        categoryId: bug,
        statusId: newStatus,
        authorId: viewerId,
        ...data,
      },
    });

  async function list(query = '') {
    const response = await testApp.get(`${PATH}?${query}`, token).expect(200);
    const { items, total } = response.body as Page;
    return { titles: items.map(({ title }) => title), total };
  }

  const day = (number: number) => new Date(Date.UTC(2026, 0, number));

  it('requires sign-in', async () => {
    await request(testApp.server).get(PATH).expect(401);
    await request(testApp.server).get(`${PATH}/${randomUUID()}`).expect(401);
  });

  it('is empty at first', async () => {
    expect(await list()).toEqual({ titles: [], total: 0 });
  });

  it('shows counts, the author and the vote of the viewer', async () => {
    const other = await testApp.addRequest(bug, newStatus);
    const mine = await add('Mine', { createdAt: day(1) });
    await prisma.vote.createMany({
      data: [
        { requestId: mine.id, userId: viewerId },
        { requestId: mine.id, userId: other.authorId },
        { requestId: other.id, userId: other.authorId },
      ],
    });
    const comment = { requestId: mine.id, authorId: viewerId, body: 'Hi' };
    await prisma.comment.createMany({
      data: [
        { ...comment, isApproved: true },
        { ...comment, isApproved: false },
      ],
    });

    const response = await testApp.get(PATH, token).expect(200);
    expect(response.body).toMatchObject({
      total: 2,
      items: [
        { id: other.id, voteCount: 1, hasVoted: false, commentCount: 0 },
        {
          id: mine.id,
          categoryId: bug,
          statusId: newStatus,
          author: { id: viewerId, displayName: 'Test Person' },
          voteCount: 2,
          hasVoted: true,
          commentCount: 1,
        },
      ],
    });
    expect(response.text).not.toContain('requests-list-e2e.test');

    const details = await testApp.get(`${PATH}/${mine.id}`, token).expect(200);
    expect(details.body).toMatchObject({
      title: 'Mine',
      description: 'Some details',
      voteCount: 2,
    });
    await testApp.get(`${PATH}/${randomUUID()}`, token).expect(404);
  });

  it('sorts as chosen, always with pinned requests first', async () => {
    const oldest = await add('Oldest', { createdAt: day(1) });
    await add('Middle', { createdAt: day(2), updatedAt: day(9) });
    await add('Newest', { createdAt: day(3), updatedAt: day(3) });
    await add('Pinned', {
      createdAt: day(1),
      updatedAt: day(1),
      isPinned: true,
    });
    await prisma.feedbackRequest.update({
      where: { id: oldest.id },
      data: { updatedAt: day(4) },
    });
    await prisma.vote.create({
      data: { requestId: oldest.id, userId: viewerId },
    });

    const titles = async (sort: string) => (await list(`sort=${sort}`)).titles;
    const newest = ['Pinned', 'Newest', 'Middle', 'Oldest'];
    expect((await list()).titles).toEqual(newest);
    expect(await titles('NEWEST')).toEqual(newest);
    expect(await titles('MOST_VOTED')).toEqual([
      'Pinned',
      'Oldest',
      'Newest',
      'Middle',
    ]);
    expect(await titles('RECENTLY_UPDATED')).toEqual([
      'Pinned',
      'Middle',
      'Oldest',
      'Newest',
    ]);
  });

  it('combines filters, and accepts several values', async () => {
    await add('Bug, new', { createdAt: day(1) });
    await add('Bug, done', { createdAt: day(2), statusId: done });
    await add('Feature, done', {
      createdAt: day(3),
      statusId: done,
      categoryId: feature,
    });

    expect((await list(`categoryId=${bug}`)).total).toBe(2);
    expect(await list(`categoryId=${bug}&statusId=${done}`)).toEqual({
      titles: ['Bug, done'],
      total: 1,
    });
    const both = `categoryId=${bug}&categoryId=${feature}&statusId=${done}`;
    expect((await list(both)).titles).toEqual(['Feature, done', 'Bug, done']);
    expect((await list(`statusId=${randomUUID()}`)).total).toBe(0);
  });

  it('searches the title and description as plain text', async () => {
    await add('Export to CSV', { createdAt: day(1) });
    await add('Reports', {
      createdAt: day(2),
      description: 'Add a csv export button',
    });
    await add('Scale 100% wide', { createdAt: day(3) });
    await add('Scale 1000 wide', { createdAt: day(4) });

    const search = async (text: string) =>
      (await list(`search=${encodeURIComponent(text)}`)).titles;
    expect(await search(' CSV ')).toEqual(['Reports', 'Export to CSV']);
    expect(await search('100%')).toEqual(['Scale 100% wide']);
    expect(await search('_')).toEqual([]);
    expect(await search("'; drop table users; --")).toEqual([]);
    expect(await search('\0')).toHaveLength(4);
  });

  it('splits results into stable pages', async () => {
    const createdAt = day(1);
    const names = ['A', 'B', 'C', 'D', 'E'];
    await Promise.all(names.map((name) => add(name, { createdAt })));

    const pages = await Promise.all(
      [1, 2, 3, 4].map((page) => list(`page=${page}&pageSize=2`)),
    );
    expect(pages.map(({ total }) => total)).toEqual([5, 5, 5, 5]);
    expect(pages.map(({ titles }) => titles.length)).toEqual([2, 2, 1, 0]);
    expect(pages.flatMap(({ titles }) => titles).sort()).toEqual(names);
  });

  it.each([
    'sort=RANDOM',
    'statusId=x',
    'categoryId=',
    'page=0',
    'pageSize=101',
    `search=${'x'.repeat(101)}`,
    'search=a&search=b',
    'authorEmail=a',
  ])('rejects the query %s', (query) =>
    testApp.get(`${PATH}?${query}`, token).expect(400),
  );
});
