import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { adminRole, createTestApp } from './support/test-app';
import type { TestApp } from './support/test-app';

const PATH = '/api/requests';

describe('Own requests', () => {
  let testApp: TestApp;
  let prisma: TestApp['prisma'];
  let token: string;
  let categoryId: string;
  let defaultStatusId: string;

  beforeAll(async () => {
    testApp = await createTestApp('requests-own-e2e.test');
    prisma = testApp.prisma;
  });

  beforeEach(async () => {
    token = await testApp.tokens.issue(testApp.newClaims());
    categoryId = await testApp.addCategory('Bug');
    await testApp.addStatus('Planned');
    defaultStatusId = await testApp.addStatus('New', true);
  });

  afterEach(() => testApp.reset());
  afterAll(() => testApp.app.close());

  const input = (changes = {}) => ({
    title: 'Export to CSV',
    description: 'We copy numbers by hand.',
    categoryId,
    ...changes,
  });

  const submit = (body: object = input(), as = token) =>
    testApp.send('post', PATH, as, body);

  async function submitted(as = token) {
    const response = await submit(input(), as).expect(201);
    return `${PATH}/${(response.body as { id: string }).id}`;
  }

  const setLimit = (value: number) =>
    prisma.appSetting.create({
      data: { key: 'submissions.dailyLimit', value },
    });

  describe('listing', () => {
    const OWN = '/api/users/me/requests';
    const titles = async (query = '', as = token) => {
      const response = await testApp.get(`${OWN}?${query}`, as).expect(200);
      const { items, total } = response.body as {
        items: { title: string }[];
        total: number;
      };
      return { titles: items.map(({ title }) => title), total };
    };

    it('shows only the requests of the user in the token', async () => {
      const otherToken = await testApp.tokens.issue(testApp.newClaims());
      await submit(input({ title: 'Mine' })).expect(201);
      await submit(input({ title: 'Theirs' }), otherToken).expect(201);

      expect(await titles()).toEqual({ titles: ['Mine'], total: 1 });
      expect(await titles('', otherToken)).toEqual({
        titles: ['Theirs'],
        total: 1,
      });
    });

    it('is also limited for admins', async () => {
      const adminToken = await testApp.tokens.issue(
        testApp.newClaims(adminRole),
      );
      await submit().expect(201);
      expect(await titles('', adminToken)).toEqual({ titles: [], total: 0 });
    });

    it('keeps the search and filters inside the own requests', async () => {
      const otherToken = await testApp.tokens.issue(testApp.newClaims());
      const otherCategory = await testApp.addCategory('Feature');
      await submit(input({ title: 'Export A' })).expect(201);
      await submit(
        input({ title: 'Export B', categoryId: otherCategory }),
      ).expect(201);
      await submit(input({ title: 'Export C' }), otherToken).expect(201);

      expect((await titles('search=export')).total).toBe(2);
      expect(await titles(`search=export&categoryId=${otherCategory}`)).toEqual(
        { titles: ['Export B'], total: 1 },
      );
      expect(await titles('pageSize=1&page=2')).toMatchObject({ total: 2 });
    });

    it('refuses to list the requests of someone else', () =>
      testApp.get(`${OWN}?authorId=${randomUUID()}`, token).expect(400));
  });

  describe('submitting', () => {
    it('requires sign-in', () =>
      request(testApp.server).post(PATH).send(input()).expect(401));

    it('uses the signed-in user and the default status', async () => {
      const response = await submit(input({ title: '  Export to CSV ' }));
      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({
        ...input(),
        statusId: defaultStatusId,
        isPinned: false,
        voteCount: 0,
        commentCount: 0,
        author: { displayName: 'Test Person' },
      });
    });

    it('explains every missing field', async () => {
      const response = await submit({}).expect(400);
      expect(response.body).toMatchObject({
        code: 'VALIDATION_FAILED',
        errors: [
          { field: 'title', message: 'Enter a title.' },
          { field: 'description', message: 'Describe your request.' },
          { field: 'categoryId', message: 'Choose a category.' },
        ],
      });
    });

    it.each([
      { title: '   ' },
      { title: 'x'.repeat(151) },
      { description: 'x'.repeat(5001) },
      { statusId: randomUUID() },
      { authorId: randomUUID() },
      { isPinned: true },
    ])('rejects %j', async (changes) => {
      await submit(input(changes)).expect(400);
      expect(await prisma.feedbackRequest.count()).toBe(0);
    });

    it('refuses a retired or unknown category', async () => {
      const retired = await prisma.category.create({
        data: { name: 'Old', isActive: false },
      });
      for (const id of [retired.id, randomUUID()]) {
        const response = await submit(input({ categoryId: id })).expect(400);
        expect(response.body).toMatchObject({
          errors: [
            { field: 'categoryId', message: 'Choose an active category.' },
          ],
        });
      }
    });
  });

  describe('submission limit', () => {
    it('is applied for each user, even to simultaneous requests', async () => {
      await setLimit(2);
      const responses = await Promise.all([1, 2, 3, 4].map(() => submit()));
      expect(responses.map(({ status }) => status).sort()).toEqual([
        201, 201, 429, 429,
      ]);
      const refused = responses.find(({ status }) => status === 429);
      expect(refused?.body).toMatchObject({ code: 'SUBMISSION_LIMIT_REACHED' });

      const other = await testApp.tokens.issue(testApp.newClaims());
      await submit(input(), other).expect(201);
    });

    it('ignores requests older than 24 hours', async () => {
      await setLimit(1);
      await submit().expect(201);
      await submit().expect(429);
      const createdAt = new Date(Date.now() - 25 * 60 * 60 * 1000);
      await prisma.feedbackRequest.updateMany({ data: { createdAt } });
      await submit().expect(201);
    });
  });

  describe('editing and deleting', () => {
    it('lets the author edit and delete', async () => {
      const path = await submitted();
      const edited = await testApp
        .send('patch', path, token, { title: 'New title' })
        .expect(200);
      expect(edited.body).toMatchObject(input({ title: 'New title' }));

      await testApp.send('delete', path, token).expect(204);
      await testApp.get(path, token).expect(404);
      await testApp.send('delete', path, token).expect(404);
      await testApp.send('patch', path, token, { title: 'A' }).expect(404);
    });

    it('refuses everyone else, including admins', async () => {
      const path = await submitted();
      await request(testApp.server).patch(path).expect(401);
      await request(testApp.server).delete(path).expect(401);

      const claims = [testApp.newClaims(), testApp.newClaims(adminRole)];
      for (const claim of claims) {
        const other = await testApp.tokens.issue(claim);
        await testApp.send('patch', path, other, { title: 'X' }).expect(403);
        await testApp.send('delete', path, other).expect(403);
      }
      await testApp.get(path, token).expect(200);
    });

    it('does not let the author change the status or pin', async () => {
      const path = await submitted();
      const changes = [
        { statusId: defaultStatusId },
        { isPinned: true },
        { title: null },
      ];
      for (const change of changes) {
        await testApp.send('patch', path, token, change).expect(400);
      }
    });

    it('can keep a category that was retired, but not choose it', async () => {
      const path = await submitted();
      const other = await testApp.addCategory('Other');
      await prisma.category.update({
        where: { id: categoryId },
        data: { isActive: false },
      });
      const change = (body: object) => testApp.send('patch', path, token, body);
      await change({ title: 'Edited', categoryId }).expect(200);
      await change({ categoryId: other }).expect(200);
      await change({ categoryId }).expect(400);
    });
  });
});
