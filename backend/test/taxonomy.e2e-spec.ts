import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { adminRole, createTestApp } from './support/test-app';
import type { TestApp } from './support/test-app';

const CATEGORIES = '/api/admin/categories';
const STATUSES = '/api/admin/statuses';
const COLOR = '#123456';

interface Item {
  id: string;
  name: string;
}

describe('Category and status management', () => {
  let testApp: TestApp;
  let prisma: TestApp['prisma'];
  let adminToken: string;
  let userToken: string;

  beforeAll(async () => {
    testApp = await createTestApp('taxonomy-e2e.test');
    prisma = testApp.prisma;
    const { tokens, newClaims } = testApp;
    adminToken = await tokens.issue(newClaims(adminRole));
    userToken = await tokens.issue(newClaims());
  });

  afterEach(async () => {
    await prisma.feedbackRequest.deleteMany();
    await prisma.category.deleteMany();
    await prisma.status.deleteMany();
  });

  afterAll(async () => {
    await testApp.removeTestUsers();
    await testApp.app.close();
  });

  type Method = 'post' | 'put' | 'patch' | 'delete';

  const send = (
    method: Method,
    path: string,
    body?: object,
    token = adminToken,
  ) =>
    request(testApp.server)
      [method](path)
      .set('Authorization', `Bearer ${token}`)
      .send(body);

  const addCategory = (name: string, isActive = true) =>
    prisma.category.create({ data: { name, isActive } });

  const addStatus = (name: string, data = {}) =>
    prisma.status.create({ data: { name, color: COLOR, ...data } });

  async function addRequest(categoryId: string, statusId: string) {
    const author = await prisma.user.create({
      data: {
        keycloakId: randomUUID(),
        email: `${randomUUID()}@taxonomy-e2e.test`,
        displayName: 'Author',
      },
    });
    await prisma.feedbackRequest.create({
      data: {
        title: 'Title',
        description: 'Description',
        authorId: author.id,
        categoryId,
        statusId,
      },
    });
  }

  describe('access', () => {
    const id = randomUUID();
    const routes: [Method, string][] = [
      ['post', CATEGORIES],
      ['put', `${CATEGORIES}/order`],
      ['patch', `${CATEGORIES}/${id}`],
      ['delete', `${CATEGORIES}/${id}`],
      ['post', STATUSES],
      ['put', `${STATUSES}/order`],
      ['put', `${STATUSES}/${id}/default`],
      ['patch', `${STATUSES}/${id}`],
      ['delete', `${STATUSES}/${id}`],
    ];

    it.each(routes)('%s %s is for admins only', async (method, path) => {
      await request(testApp.server)[method](path).expect(401);
      await send(method, path, {}, userToken).expect(403);
    });
  });

  describe('categories', () => {
    it('are added at the end, with a trimmed name', async () => {
      await prisma.category.create({ data: { name: 'First', sortOrder: 5 } });
      const response = await send('post', CATEGORIES, {
        name: '  Docs ',
      }).expect(201);

      const created = response.body as Item;
      expect(created).toEqual({
        id: created.id,
        name: 'Docs',
        isActive: true,
      });
      const stored = await prisma.category.findUniqueOrThrow({
        where: { id: created.id },
      });
      expect(stored.sortOrder).toBe(6);
    });

    it.each([
      [{}, 'Enter a name.'],
      [{ name: '   ' }, 'Enter a name.'],
      [{ name: 'x'.repeat(51) }, 'Use 50 characters or fewer.'],
    ])('explain an invalid name: %j', async (body, message) => {
      const response = await send('post', CATEGORIES, body).expect(400);
      expect(response.body).toMatchObject({
        code: 'VALIDATION_FAILED',
        errors: [{ field: 'name', message }],
      });
    });

    it('need a unique name, ignoring case', async () => {
      await addCategory('Bug');
      const other = await addCategory('Other');
      const expected = {
        code: 'NAME_ALREADY_USED',
        errors: [{ field: 'name' }],
      };
      const created = await send('post', CATEGORIES, { name: 'bug' });
      expect(created.status).toBe(409);
      expect(created.body).toMatchObject(expected);

      const path = `${CATEGORIES}/${other.id}`;
      const renamed = await send('patch', path, { name: 'BUG' }).expect(409);
      expect(renamed.body).toMatchObject(expected);
    });

    it('can be renamed, retired and restored', async () => {
      await addCategory('Other');
      const { id } = await addCategory('Bug');
      const path = `${CATEGORIES}/${id}`;

      await send('patch', path, { name: 'Defect' }).expect(200, {
        id,
        name: 'Defect',
        isActive: true,
      });
      const retired = await send('patch', path, { isActive: false });
      expect(retired.body).toMatchObject({ name: 'Defect', isActive: false });
      const restored = await send('patch', path, { isActive: true });
      expect(restored.body).toMatchObject({ isActive: true });
    });

    it('reject null and unknown fields', async () => {
      const { id } = await addCategory('Bug');
      const path = `${CATEGORIES}/${id}`;
      await send('patch', path, { name: null }).expect(400);
      await send('patch', path, { isActive: null }).expect(400);
      await send('patch', path, { sortOrder: 1 }).expect(400);
    });

    it('keep at least one active', async () => {
      const { id } = await addCategory('Bug');
      await addCategory('Old', false);
      const path = `${CATEGORIES}/${id}`;
      const expected = { code: 'LAST_ACTIVE_CATEGORY' };

      const retired = await send('patch', path, { isActive: false });
      expect(retired.status).toBe(409);
      expect(retired.body).toMatchObject(expected);
      const deleted = await send('delete', path).expect(409);
      expect(deleted.body).toMatchObject(expected);
    });

    it('keep one active when admins retire them at the same time', async () => {
      const items = await Promise.all(
        ['A', 'B', 'C'].map((n) => addCategory(n)),
      );
      const responses = await Promise.all(
        items.map(({ id }) =>
          send('patch', `${CATEGORIES}/${id}`, { isActive: false }),
        ),
      );
      expect(responses.map(({ status }) => status).sort()).toEqual([
        200, 200, 409,
      ]);
      expect(await prisma.category.count({ where: { isActive: true } })).toBe(
        1,
      );
    });

    it('can be deleted only while unused', async () => {
      const [used, unused, status] = await Promise.all([
        addCategory('Used'),
        addCategory('Unused'),
        addStatus('New'),
      ]);
      await addRequest(used.id, status.id);

      await send('delete', `${CATEGORIES}/${unused.id}`).expect(204);
      await addCategory('Another');
      const response = await send('delete', `${CATEGORIES}/${used.id}`);
      expect(response.status).toBe(409);
      expect(response.body).toMatchObject({ code: 'IN_USE' });
    });

    it('return 404 when missing and 400 for a malformed ID', async () => {
      const path = `${CATEGORIES}/${randomUUID()}`;
      await send('patch', path, { name: 'Name' }).expect(404);
      await send('patch', path, { isActive: false }).expect(404);
      await send('delete', path).expect(404);
      await send('delete', `${CATEGORIES}/not-an-id`).expect(400);
    });

    it('can be reordered, but only as a complete list', async () => {
      const [a, b, c] = await Promise.all([
        addCategory('A'),
        addCategory('B'),
        addCategory('C', false),
      ]);
      const path = `${CATEGORIES}/order`;
      const ids = [c.id, a.id, b.id];
      const response = await send('put', path, { ids }).expect(200);
      expect((response.body as Item[]).map(({ name }) => name)).toEqual([
        'C',
        'A',
        'B',
      ]);

      const partial = await send('put', path, { ids: [a.id, b.id] });
      expect(partial.status).toBe(409);
      expect(partial.body).toMatchObject({ code: 'LIST_OUTDATED' });
      await send('put', path, { ids: ['x'] }).expect(400);
      await send('put', path, {}).expect(400);
    });
  });

  describe('statuses', () => {
    it('are added with a color', async () => {
      const response = await send('post', STATUSES, {
        name: 'Blocked',
        color: '#AABBCC',
      }).expect(201);
      expect(response.body).toMatchObject({
        name: 'Blocked',
        color: '#aabbcc',
        isActive: true,
        isDefault: false,
      });
      const invalid = await send('post', STATUSES, {
        name: 'Other',
        color: 'red',
      }).expect(400);
      expect(invalid.body).toMatchObject({ errors: [{ field: 'color' }] });
    });

    it('protect the default from being retired or deleted', async () => {
      const { id } = await addStatus('New', { isDefault: true });
      const path = `${STATUSES}/${id}`;
      const expected = { code: 'DEFAULT_STATUS_REQUIRED' };
      const retired = await send('patch', path, { isActive: false });
      expect(retired.status).toBe(409);
      expect(retired.body).toMatchObject(expected);
      const deleted = await send('delete', path).expect(409);
      expect(deleted.body).toMatchObject(expected);
    });

    it('allow choosing another active default', async () => {
      const old = await addStatus('New', { isDefault: true });
      const next = await addStatus('Next');
      const retired = await addStatus('Old', { isActive: false });

      const refused = await send('put', `${STATUSES}/${retired.id}/default`);
      expect(refused.status).toBe(409);
      expect(refused.body).toMatchObject({ code: 'STATUS_RETIRED' });
      await send('put', `${STATUSES}/${randomUUID()}/default`).expect(404);

      const path = `${STATUSES}/${next.id}/default`;
      const response = await send('put', path).expect(200);
      expect(response.body).toMatchObject({ id: next.id, isDefault: true });
      await send('patch', `${STATUSES}/${old.id}`, { isActive: false }).expect(
        200,
      );
    });

    it('have one default when admins choose at the same time', async () => {
      await addStatus('New', { isDefault: true });
      const items = await Promise.all(['A', 'B', 'C'].map((n) => addStatus(n)));
      const responses = await Promise.all(
        items.map(({ id }) => send('put', `${STATUSES}/${id}/default`)),
      );
      expect(responses.map(({ status }) => status)).toEqual([200, 200, 200]);
      expect(await prisma.status.count({ where: { isDefault: true } })).toBe(1);
    });

    it('can be edited, reordered and deleted while unused', async () => {
      const a = await addStatus('A');
      const b = await addStatus('B');
      await addRequest((await addCategory('Bug')).id, a.id);

      const edited = await send('patch', `${STATUSES}/${b.id}`, {
        color: '#000000',
      }).expect(200);
      expect(edited.body).toMatchObject({ name: 'B', color: '#000000' });

      const ids = [b.id, a.id];
      const ordered = await send('put', `${STATUSES}/order`, { ids });
      expect((ordered.body as Item[]).map(({ id }) => id)).toEqual(ids);

      await send('delete', `${STATUSES}/${b.id}`).expect(204);
      const used = await send('delete', `${STATUSES}/${a.id}`).expect(409);
      expect(used.body).toMatchObject({ code: 'IN_USE' });
    });
  });
});
