import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { createTestApp } from './support/test-app';
import type { TestApp } from './support/test-app';

type Method = 'get' | 'post' | 'put' | 'patch' | 'delete';

/**
 * Every route of the API. Adding a route fails the first test until it is
 * listed here, so nobody can forget to decide who may use it.
 */
const PUBLIC_ROUTES = ['get /health/live', 'get /health/ready'];

const USER_ROUTES = [
  'get /api/bootstrap',
  'get /api/users/me',
  'patch /api/users/me',
  'delete /api/users/me',
  'get /api/users/me/preferences',
  'patch /api/users/me/preferences',
  'get /api/users/me/requests',
  'get /api/requests',
  'post /api/requests',
  'get /api/requests/{id}',
  'patch /api/requests/{id}',
  'delete /api/requests/{id}',
  'put /api/requests/{requestId}/vote',
  'delete /api/requests/{requestId}/vote',
  'get /api/requests/{requestId}/comments',
  'post /api/requests/{requestId}/comments',
  'patch /api/comments/{id}',
  'delete /api/comments/{id}',
];

const ADMIN_ROUTES = [
  'get /api/admin/settings',
  'patch /api/admin/settings',
  'get /api/admin/invitations',
  'post /api/admin/invitations',
  'delete /api/admin/invitations/{id}',
  'post /api/admin/categories',
  'put /api/admin/categories/order',
  'patch /api/admin/categories/{id}',
  'delete /api/admin/categories/{id}',
  'post /api/admin/statuses',
  'put /api/admin/statuses/order',
  'patch /api/admin/statuses/{id}',
  'delete /api/admin/statuses/{id}',
  'put /api/admin/statuses/{id}/default',
  'patch /api/admin/requests/{id}',
  'delete /api/admin/requests/{id}',
  'get /api/admin/comments/pending',
  'put /api/admin/comments/{id}/approval',
  'delete /api/admin/comments/{id}',
];

const toCall = (route: string) => {
  const [method, path] = route.split(' ');
  return {
    method: method as Method,
    path: path.replace(/\{\w+\}/g, randomUUID()),
  };
};

describe('Permissions', () => {
  let testApp: TestApp;
  let userToken: string;

  beforeAll(async () => {
    testApp = await createTestApp('permissions-e2e.test');
    userToken = await testApp.tokens.issue(testApp.newClaims());
  });

  afterAll(async () => {
    await testApp.reset();
    await testApp.app.close();
  });

  it('are decided for every route', async () => {
    const response = await request(testApp.server)
      .get('/api/openapi.json')
      .expect(200);
    const { paths } = response.body as {
      paths: Record<string, Record<string, unknown>>;
    };
    const routes = Object.entries(paths).flatMap(([path, methods]) =>
      Object.keys(methods).map((method) => `${method} ${path}`),
    );
    expect(routes.sort()).toEqual(
      [...PUBLIC_ROUTES, ...USER_ROUTES, ...ADMIN_ROUTES].sort(),
    );
  });

  it.each(PUBLIC_ROUTES)('anyone can call %s', async (route) => {
    const { method, path } = toCall(route);
    await request(testApp.server)[method](path).expect(200);
  });

  it.each([...USER_ROUTES, ...ADMIN_ROUTES])(
    'a visitor cannot call %s',
    async (route) => {
      const { method, path } = toCall(route);
      await request(testApp.server)[method](path).expect(401);
    },
  );

  it.each(ADMIN_ROUTES)('a regular user cannot call %s', async (route) => {
    const { method, path } = toCall(route);
    const response = await request(testApp.server)
      [method](path)
      .set('Authorization', `Bearer ${userToken}`)
      .expect(403);
    expect(response.body).toMatchObject({ code: 'FORBIDDEN' });
  });
});
