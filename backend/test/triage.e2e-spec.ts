import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { adminRole, createTestApp } from './support/test-app';
import type { TestApp } from './support/test-app';

describe('Request triage', () => {
  let testApp: TestApp;
  let prisma: TestApp['prisma'];
  let adminToken: string;
  let path: string;
  let requestId: string;
  let initialStatusId: string;

  beforeAll(async () => {
    testApp = await createTestApp('triage-e2e.test');
    prisma = testApp.prisma;
    const claims = testApp.newClaims(adminRole);
    adminToken = await testApp.tokens.issue(claims);
  });

  beforeEach(async () => {
    const category = await prisma.category.create({ data: { name: 'Bug' } });
    const status = await addStatus('New');
    const created = await testApp.addRequest(category.id, status.id);
    initialStatusId = status.id;
    requestId = created.id;
    path = `/api/admin/requests/${requestId}`;
  });

  afterEach(async () => {
    await prisma.feedbackRequest.deleteMany();
    await prisma.category.deleteMany();
    await prisma.status.deleteMany();
    await testApp.removeTestUsers();
  });

  afterAll(() => testApp.app.close());

  const addStatus = (name: string, isActive = true) =>
    prisma.status.create({ data: { name, color: '#123456', isActive } });

  const triage = (body: object, target = path) =>
    testApp.send('patch', target, adminToken, body);

  const findRequest = () =>
    prisma.feedbackRequest.findUniqueOrThrow({ where: { id: requestId } });

  it('is for admins only, even for the author of the request', async () => {
    await request(testApp.server).patch(path).expect(401);

    const claims = testApp.newClaims();
    const token = await testApp.tokens.issue(claims);
    await testApp.get('/api/users/me', token).expect(200);
    await prisma.feedbackRequest.update({
      where: { id: requestId },
      data: { author: { connect: { email: claims.email } } },
    });
    await testApp.send('patch', path, token, { isPinned: true }).expect(403);
    expect((await findRequest()).isPinned).toBe(false);
  });

  it('changes the status without touching the pin', async () => {
    await triage({ isPinned: true }).expect(200);
    const { id: statusId } = await addStatus('Planned');

    const response = await triage({ statusId }).expect(200);
    expect(response.body).toMatchObject({
      id: requestId,
      statusId,
      isPinned: true,
    });
    expect(await findRequest()).toMatchObject({ statusId, isPinned: true });
  });

  it('pins and unpins without touching the status', async () => {
    const createdRequest = await findRequest();
    const pinned = await triage({ isPinned: true }).expect(200);
    expect(pinned.body).toMatchObject({
      isPinned: true,
      statusId: initialStatusId,
    });
    const { updatedAt } = pinned.body as { updatedAt: string };
    expect(updatedAt).toBe(createdRequest.updatedAt.toISOString());

    const unpinned = await triage({ isPinned: false }).expect(200);
    expect(unpinned.body).toMatchObject({ isPinned: false });
  });

  it('refuses a retired or unknown status, and changes nothing', async () => {
    const retired = await addStatus('Old', false);
    for (const statusId of [retired.id, randomUUID()]) {
      const response = await triage({ statusId, isPinned: true }).expect(400);
      expect(response.body).toMatchObject({
        code: 'VALIDATION_FAILED',
        errors: [{ field: 'statusId', message: 'Choose an active status.' }],
      });
    }
    expect(await findRequest()).toMatchObject({
      statusId: initialStatusId,
      isPinned: false,
    });
  });

  it('can still pin a request whose status was retired', async () => {
    await prisma.status.update({
      where: { id: initialStatusId },
      data: { isActive: false },
    });
    await triage({ isPinned: true }).expect(200);
  });

  it.each([
    { statusId: 'x' },
    { statusId: null },
    { isPinned: 'yes' },
    { isPinned: null },
    { title: 'Changed by admin' },
  ])('rejects %j', (body) => triage(body).expect(400));

  it('returns 404 for a missing request', () =>
    triage({ isPinned: true }, `/api/admin/requests/${randomUUID()}`).expect(
      404,
    ));
});
