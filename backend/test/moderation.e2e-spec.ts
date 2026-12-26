import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { adminRole, createTestApp } from './support/test-app';
import type { TestApp } from './support/test-app';

const COMMENTS = '/api/admin/comments';
const PENDING = `${COMMENTS}/pending`;

describe('Moderation', () => {
  let testApp: TestApp;
  let prisma: TestApp['prisma'];
  let adminToken: string;
  let feedback: { id: string; authorId: string };

  beforeAll(async () => {
    testApp = await createTestApp('moderation-e2e.test');
    prisma = testApp.prisma;
    const claims = testApp.newClaims(adminRole);
    adminToken = await testApp.tokens.issue(claims);
  });

  beforeEach(async () => {
    const category = await prisma.category.create({ data: { name: 'Bug' } });
    const status = await prisma.status.create({
      data: { name: 'New', color: '#123456' },
    });
    feedback = await testApp.addRequest(category.id, status.id);
  });

  afterEach(async () => {
    await prisma.feedbackRequest.deleteMany();
    await prisma.category.deleteMany();
    await prisma.status.deleteMany();
    await testApp.removeTestUsers();
  });

  afterAll(() => testApp.app.close());

  const addComment = (body: string, isApproved = false, createdAt?: Date) =>
    prisma.comment.create({
      data: {
        body,
        isApproved,
        createdAt,
        requestId: feedback.id,
        authorId: feedback.authorId,
      },
    });

  const removeAsAdmin = (path: string) =>
    testApp.send('delete', path, adminToken);

  it('is for admins only', async () => {
    const { id } = await addComment('Hello');
    const routes = [
      ['get', PENDING],
      ['put', `${COMMENTS}/${id}/approval`],
      ['delete', `${COMMENTS}/${id}`],
      ['delete', `/api/admin/requests/${feedback.id}`],
    ] as const;
    const userToken = await testApp.tokens.issue(testApp.newClaims());

    for (const [method, path] of routes) {
      await request(testApp.server)[method](path).expect(401);
      await request(testApp.server)
        [method](path)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);
    }
    expect(await prisma.comment.count({ where: { isApproved: false } })).toBe(
      1,
    );
  });

  describe('pending comments', () => {
    it('are listed oldest first, with their author and request', async () => {
      const newer = await addComment('Newer', false, new Date('2026-02-02'));
      const older = await addComment('Older', false, new Date('2026-01-01'));
      await addComment('Visible', true);

      const response = await testApp.get(PENDING, adminToken).expect(200);
      expect(response.body).toMatchObject({
        total: 2,
        page: 1,
        pageSize: 20,
        items: [
          {
            id: older.id,
            body: 'Older',
            author: { id: feedback.authorId, displayName: 'Author' },
            request: { id: feedback.id, title: 'Test request' },
          },
          { id: newer.id },
        ],
      });
      expect(response.text).not.toContain('@moderation-e2e.test');
    });

    it('are split into pages', async () => {
      await addComment('First', false, new Date('2026-01-01'));
      await addComment('Second', false, new Date('2026-01-02'));

      const path = `${PENDING}?page=2&pageSize=1`;
      const response = await testApp.get(path, adminToken).expect(200);
      expect(response.body).toMatchObject({
        total: 2,
        items: [{ body: 'Second' }],
      });
    });

    it.each(['page=0', 'pageSize=101', 'page=x', 'sort=body'])(
      'reject the query %s',
      (query) => testApp.get(`${PENDING}?${query}`, adminToken).expect(400),
    );
  });

  it('approves a comment without marking it as edited', async () => {
    const comment = await addComment('Hello');
    const path = `${COMMENTS}/${comment.id}/approval`;
    const version = { updatedAt: comment.updatedAt };
    await testApp.send('put', path, adminToken, version).expect(204);
    await testApp.send('put', path, adminToken, version).expect(204);

    const { isApproved, updatedAt } = await prisma.comment.findUniqueOrThrow({
      where: { id: comment.id },
    });
    expect({ isApproved, updatedAt }).toEqual({
      isApproved: true,
      updatedAt: comment.updatedAt,
    });
  });

  it('does not approve text that the admin has not read', async () => {
    const comment = await addComment('Harmless');
    const path = `${COMMENTS}/${comment.id}/approval`;
    await prisma.comment.update({
      where: { id: comment.id },
      data: { body: 'Spam', updatedAt: new Date(Date.now() + 1000) },
    });

    const version = { updatedAt: comment.updatedAt };
    const response = await testApp
      .send('put', path, adminToken, version)
      .expect(409);
    expect(response.body).toMatchObject({ code: 'COMMENT_CHANGED' });
    await testApp.send('put', path, adminToken).expect(400);
    expect(await prisma.comment.count({ where: { isApproved: true } })).toBe(0);
  });

  it('deletes any comment and keeps the request', async () => {
    const pending = await addComment('Pending');
    const visible = await addComment('Visible', true);
    await removeAsAdmin(`${COMMENTS}/${pending.id}`).expect(204);
    await removeAsAdmin(`${COMMENTS}/${visible.id}`).expect(204);

    const { id } = feedback;
    expect(await prisma.comment.count({ where: { requestId: id } })).toBe(0);
    expect(await prisma.feedbackRequest.count({ where: { id } })).toBe(1);
  });

  it('deletes a request with its votes and comments', async () => {
    const { id: requestId, authorId } = feedback;
    await addComment('Hello');
    await prisma.vote.create({ data: { requestId, userId: authorId } });

    await removeAsAdmin(`/api/admin/requests/${requestId}`).expect(204);
    expect(await prisma.comment.count({ where: { requestId } })).toBe(0);
    expect(await prisma.vote.count({ where: { requestId } })).toBe(0);
  });

  it('returns 404 for something that no longer exists', async () => {
    const id = randomUUID();
    await removeAsAdmin(`${COMMENTS}/${id}`).expect(404);
    await removeAsAdmin(`/api/admin/requests/${id}`).expect(404);
    const path = `${COMMENTS}/${id}/approval`;
    const version = { updatedAt: new Date() };
    await testApp.send('put', path, adminToken, version).expect(404);
  });
});
