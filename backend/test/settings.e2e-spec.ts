import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { adminRole, createTestApp } from './support/test-app';
import type { TestApp } from './support/test-app';

const SETTINGS = '/api/admin/settings';
const INVITATIONS = '/api/admin/invitations';
const DOMAIN = 'settings-e2e.test';

const defaults = {
  'registration.policy': 'OPEN',
  'registration.allowedDomains': [],
  'comments.requireApproval': false,
  'submissions.dailyLimit': 5,
  'features.voting': true,
  'preferences.theme': 'SYSTEM',
  'preferences.language': 'en',
  'preferences.defaultSort': 'NEWEST',
  'preferences.notifyOnComment': true,
  'preferences.notifyOnVote': true,
  'preferences.notifyOnStatusChange': true,
  'preferences.notifyOnAccountDeletion': true,
};

describe('Application settings and invitations', () => {
  let testApp: TestApp;
  let prisma: TestApp['prisma'];
  let adminToken: string;

  beforeAll(async () => {
    testApp = await createTestApp(DOMAIN);
    prisma = testApp.prisma;
    const claims = testApp.newClaims(adminRole);
    adminToken = await testApp.tokens.issue(claims);
  });

  afterEach(async () => {
    await prisma.appSetting.deleteMany();
    await testApp.removeTestUsers();
  });

  afterAll(() => testApp.app.close());

  const change = (body: object) =>
    testApp.send('patch', SETTINGS, adminToken, body);

  const invite = (email: string) =>
    testApp.send('post', INVITATIONS, adminToken, { email });

  const signIn = async (claims = testApp.newClaims()) =>
    testApp.get('/api/bootstrap', await testApp.tokens.issue(claims));

  it('are for admins only', async () => {
    const token = await testApp.tokens.issue(testApp.newClaims());
    const routes = [
      ['get', SETTINGS],
      ['patch', SETTINGS],
      ['get', INVITATIONS],
      ['post', INVITATIONS],
      ['delete', `${INVITATIONS}/${randomUUID()}`],
    ] as const;
    for (const [method, path] of routes) {
      await request(testApp.server)[method](path).expect(401);
      await request(testApp.server)
        [method](path)
        .set('Authorization', `Bearer ${token}`)
        .expect(403);
    }
  });

  describe('settings', () => {
    it('start with the defaults and store only what changes', async () => {
      await testApp.get(SETTINGS, adminToken).expect(200, defaults);

      const expected = { ...defaults, 'submissions.dailyLimit': 10 };
      await change({ 'submissions.dailyLimit': 10 }).expect(200, expected);
      await testApp.get(SETTINGS, adminToken).expect(200, expected);

      const stored = await prisma.appSetting.findMany();
      expect(stored).toHaveLength(1);
      expect(stored[0].updatedById).not.toBeNull();
    });

    it('take effect for users on the next request', async () => {
      await change({
        'features.voting': false,
        'comments.requireApproval': true,
        'preferences.theme': 'DARK',
      }).expect(200);

      const response = await signIn();
      expect(response.body).toMatchObject({
        settings: {
          commentsRequireApproval: true,
          features: { voting: false },
        },
        preferences: { theme: 'DARK', customized: [] },
      });
    });

    it.each([
      ['registration.policy', 'CLOSED'],
      ['registration.allowedDomains', 'company.com'],
      ['registration.allowedDomains', ['not a domain']],
      ['registration.allowedDomains', ['a.com', 'A.com']],
      ['comments.requireApproval', 'yes'],
      ['submissions.dailyLimit', 0],
      ['submissions.dailyLimit', 101],
      ['submissions.dailyLimit', 1.5],
      ['features.voting', null],
      ['preferences.theme', 'BLUE'],
      ['preferences.language', 'fr'],
      ['preferences.defaultSort', 'RANDOM'],
      ['unknown.setting', true],
    ])('reject %s = %j and save nothing', async (field, value) => {
      const response = await change({
        'preferences.notifyOnComment': false,
        [field]: value,
      }).expect(400);
      expect(response.body).toMatchObject({
        code: 'VALIDATION_FAILED',
        errors: [{ field }],
      });
      expect(await prisma.appSetting.count()).toBe(0);
    });

    it('need a domain when registration is limited to domains', async () => {
      const policy = { 'registration.policy': 'RESTRICTED_DOMAINS' };
      const response = await change(policy).expect(400);
      expect(response.body).toMatchObject({
        errors: [{ field: 'registration.allowedDomains' }],
      });
      expect(await prisma.appSetting.count()).toBe(0);

      await change({
        ...policy,
        'registration.allowedDomains': [' @Company.com '],
      }).expect(200, {
        ...defaults,
        ...policy,
        'registration.allowedDomains': ['company.com'],
      });
      await change({ 'registration.allowedDomains': [] }).expect(400);
    });

    it('stay consistent when admins change them at the same time', async () => {
      await change({
        'registration.allowedDomains': ['company.com'],
      }).expect(200);
      const responses = await Promise.all([
        change({ 'registration.policy': 'RESTRICTED_DOMAINS' }),
        change({ 'registration.allowedDomains': [] }),
      ]);
      expect(responses.map(({ status }) => status).sort()).toEqual([200, 400]);
    });
  });

  describe('registration', () => {
    it('follows the policy, and an invitation opens it', async () => {
      await change({ 'registration.policy': 'INVITE_ONLY' }).expect(200);
      const claims = testApp.newClaims();
      expect((await signIn(claims)).status).toBe(403);

      const invited = await invite(` ${claims.email.toUpperCase()} `);
      expect(invited.body).toMatchObject({
        email: claims.email,
        acceptedAt: null,
      });
      expect((await signIn(claims)).status).toBe(200);

      const list = await testApp.get(INVITATIONS, adminToken).expect(200);
      expect(list.body).toMatchObject({
        total: 1,
        items: [
          { email: claims.email, acceptedAt: expect.any(String) as unknown },
        ],
      });
    });

    it('closes again when an invitation is withdrawn', async () => {
      await change({ 'registration.policy': 'INVITE_ONLY' }).expect(200);
      const claims = testApp.newClaims();
      const created = await invite(claims.email).expect(201);
      const { id } = created.body as { id: string };

      const path = `${INVITATIONS}/${id}`;
      await testApp.send('delete', path, adminToken).expect(204);
      await testApp.send('delete', path, adminToken).expect(404);
      expect((await signIn(claims)).status).toBe(403);
    });

    it('accepts only the chosen domains', async () => {
      const policy = { 'registration.policy': 'RESTRICTED_DOMAINS' };
      const setDomains = (domains: string[]) =>
        change({ ...policy, 'registration.allowedDomains': domains });
      const claims = testApp.newClaims();

      await setDomains(['company.com']).expect(200);
      expect((await signIn(claims)).status).toBe(403);
      await setDomains([DOMAIN]).expect(200);
      expect((await signIn(claims)).status).toBe(200);
    });
  });

  describe('invitations', () => {
    it('refuse invalid, repeated and already registered emails', async () => {
      await invite('not-an-email').expect(400);

      const email = `someone@${DOMAIN}`;
      await invite(email).expect(201);
      const repeated = await invite(email).expect(409);
      expect(repeated.body).toMatchObject({
        code: 'ALREADY_INVITED',
        errors: [{ field: 'email' }],
      });

      const claims = testApp.newClaims();
      await signIn(claims);
      const registered = await invite(claims.email).expect(409);
      expect(registered.body).toMatchObject({ code: 'ALREADY_REGISTERED' });
    });
  });
});
