import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { adminRole, createTestApp } from './support/test-app';
import type { TestApp } from './support/test-app';

interface Comment {
  id: string;
  body: string;
  updatedAt: string;
}

describe('Comments', () => {
  let testApp: TestApp;
  let token: string;
  let otherToken: string;
  let adminToken: string;
  let requestPath: string;
  let listPath: string;

  beforeAll(async () => {
    testApp = await createTestApp('comments-e2e.test');
  });

  beforeEach(async () => {
    const { tokens, newClaims } = testApp;
    [token, otherToken, adminToken] = await Promise.all(
      [newClaims(), newClaims(), newClaims(adminRole)].map((claims) =>
        tokens.issue(claims),
      ),
    );
    const { id } = await testApp.addRequest(
      await testApp.addCategory('Bug'),
      await testApp.addStatus('New', true),
    );
    requestPath = `/api/requests/${id}`;
    listPath = `${requestPath}/comments`;
  });

  afterEach(() => testApp.reset());
  afterAll(() => testApp.app.close());

  const requireApproval = (value: boolean) =>
    testApp.prisma.appSetting.upsert({
      where: { key: 'comments.requireApproval' },
      create: { key: 'comments.requireApproval', value },
      update: { value },
    });

  async function add(body: string, as = token) {
    const response = await testApp.send('post', listPath, as, { body });
    expect(response.status).toBe(201);
    return response.body as Comment;
  }

  async function seenBy(viewer: string) {
    const response = await testApp.get(listPath, viewer).expect(200);
    const { items, total } = response.body as {
      items: Comment[];
      total: number;
    };
    expect(total).toBe(items.length);
    return items.map(({ body }) => body);
  }

  it('require sign-in', async () => {
    const path = `/api/comments/${randomUUID()}`;
    await request(testApp.server).get(listPath).expect(401);
    await request(testApp.server).post(listPath).expect(401);
    await request(testApp.server).patch(path).expect(401);
    await request(testApp.server).delete(path).expect(401);
  });

  it('are limited for each user, even when sent together', async () => {
    const send = (as = token) =>
      testApp.send('post', listPath, as, { body: 'Hello' });
    const responses = await Promise.all(
      Array.from({ length: 12 }, () => send()),
    );
    const refused = responses.filter(({ status }) => status === 429);
    expect(refused).toHaveLength(2);
    expect(refused[0].body).toMatchObject({ code: 'COMMENT_LIMIT_REACHED' });
    expect(await testApp.prisma.comment.count()).toBe(10);
    await send(otherToken).expect(201);

    const createdAt = new Date(Date.now() - 61 * 1000);
    await testApp.prisma.comment.updateMany({ data: { createdAt } });
    await send().expect(201);
  });

  it('are visible to everyone right away by default', async () => {
    const response = await testApp
      .send('post', listPath, token, { body: ' First ' })
      .expect(201);
    expect(response.body).toMatchObject({
      body: 'First',
      isApproved: true,
      isEdited: false,
      author: { displayName: 'Test Person' },
    });
    await add('Second', otherToken);

    expect(await seenBy(otherToken)).toEqual(['First', 'Second']);
    const details = await testApp.get(requestPath, otherToken).expect(200);
    expect(details.body).toMatchObject({ commentCount: 2 });
  });

  it.each([{}, { body: '  ' }, { body: 'x'.repeat(2001) }, { body: 1 }])(
    'reject the body %j',
    (body) => testApp.send('post', listPath, token, body).expect(400),
  );

  it('cannot choose their author or approval', async () => {
    const body = { body: 'Hi', isApproved: true, authorId: randomUUID() };
    await testApp.send('post', listPath, token, body).expect(400);
  });

  it('return 404 for a missing request', () =>
    testApp
      .send('post', `/api/requests/${randomUUID()}/comments`, token, {
        body: 'Hi',
      })
      .expect(404));

  it('can be edited and deleted only by their author', async () => {
    const { id } = await add('Original');
    const path = `/api/comments/${id}`;
    for (const other of [otherToken, adminToken]) {
      await testApp.send('patch', path, other, { body: 'X' }).expect(403);
      await testApp.send('delete', path, other).expect(403);
    }

    const edited = await testApp.send('patch', path, token, { body: 'New' });
    expect(edited.status).toBe(200);
    expect(edited.body).toMatchObject({ body: 'New', isEdited: true });

    await testApp.send('delete', path, token).expect(204);
    await testApp.send('delete', path, token).expect(404);
    await testApp.send('patch', path, token, { body: 'X' }).expect(404);
  });

  describe('with approval on', () => {
    beforeEach(() => requireApproval(true));

    it('wait for an admin, and only their author sees them', async () => {
      const comment = await add('Waiting');
      expect(comment).toMatchObject({ isApproved: false });
      expect(await seenBy(token)).toEqual(['Waiting']);
      expect(await seenBy(otherToken)).toEqual([]);
      expect(await seenBy(adminToken)).toEqual(['Waiting']);
      const before = await testApp.get(requestPath, token).expect(200);
      expect(before.body).toMatchObject({ commentCount: 0 });

      const path = `/api/admin/comments/${comment.id}/approval`;
      await testApp
        .send('put', path, adminToken, { updatedAt: comment.updatedAt })
        .expect(204);
      expect(await seenBy(otherToken)).toEqual(['Waiting']);
    });

    it('do not wait when an admin writes them', async () => {
      await add('From admin', adminToken);
      expect(await seenBy(otherToken)).toEqual(['From admin']);
    });

    it('need a new approval after an edit', async () => {
      await requireApproval(false);
      const { id } = await add('Harmless');
      await requireApproval(true);

      const path = `/api/comments/${id}`;
      const edited = await testApp.send('patch', path, token, { body: 'Spam' });
      expect(edited.body).toMatchObject({ isApproved: false });
      expect(await seenBy(otherToken)).toEqual([]);
    });

    it('keep waiting when approval is switched off later', async () => {
      const { id } = await add('Waiting');
      await requireApproval(false);
      const path = `/api/comments/${id}`;
      const edited = await testApp.send('patch', path, token, { body: 'New' });
      expect(edited.body).toMatchObject({ isApproved: false });
    });
  });
});
