import { randomUUID } from 'node:crypto';
import { ServiceUnavailableException } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from './support/test-app';
import type { TestApp } from './support/test-app';

const ME = '/api/users/me';
const PREFERENCES = `${ME}/preferences`;

describe('Profile, preferences and account deletion', () => {
  let testApp: TestApp;
  let prisma: TestApp['prisma'];
  let token: string;
  let claims: ReturnType<TestApp['newClaims']>;

  beforeAll(async () => {
    testApp = await createTestApp('account-e2e.test');
    prisma = testApp.prisma;
  });

  beforeEach(async () => {
    claims = testApp.newClaims();
    token = await testApp.tokens.issue(claims);
  });

  afterEach(() => testApp.reset());
  afterAll(() => testApp.app.close());

  const change = (path: string, body: object) =>
    testApp.send('patch', path, token, body);

  it('requires sign-in', async () => {
    await request(testApp.server).patch(ME).expect(401);
    await request(testApp.server).delete(ME).expect(401);
    await request(testApp.server).get(PREFERENCES).expect(401);
    await request(testApp.server).patch(PREFERENCES).expect(401);
  });

  describe('profile', () => {
    it('changes the name and avatar, and can remove the avatar', async () => {
      const avatarUrl = 'https://images.test/me.png';
      const body = { displayName: ' New Name ', avatarUrl };
      const changed = await change(ME, body).expect(200);
      expect(changed.body).toMatchObject({
        displayName: 'New Name',
        avatarUrl,
        email: claims.email,
      });

      await change(ME, { avatarUrl: null }).expect(200);
      const profile = await testApp.get(ME, token).expect(200);
      expect(profile.body).toMatchObject({
        displayName: 'New Name',
        avatarUrl: null,
      });
    });

    it.each([
      { displayName: ' ' },
      { displayName: null },
      { displayName: 'x'.repeat(101) },
      { avatarUrl: 'http://images.test/me.png' },
      { avatarUrl: 'javascript:alert(1)' },
      { email: 'other@account-e2e.test' },
      { isAdmin: true },
    ])('rejects %j', (body) => change(ME, body).expect(400));
  });

  describe('preferences', () => {
    it('override the application, and null follows it again', async () => {
      const defaultCategoryId = await testApp.addCategory('Bug');
      const changes = { theme: 'DARK', notifyOnComment: false };
      const changed = await change(PREFERENCES, {
        ...changes,
        defaultCategoryId,
      }).expect(200);
      expect(changed.body).toMatchObject({
        ...changes,
        defaultCategoryId,
        language: 'en',
        customized: ['theme', 'notifyOnComment'],
      });

      const reset = { theme: null, defaultCategoryId: null };
      const response = await change(PREFERENCES, reset).expect(200);
      expect(response.body).toMatchObject({
        theme: 'SYSTEM',
        defaultCategoryId: null,
        customized: ['notifyOnComment'],
      });
      const saved = await testApp.get(PREFERENCES, token).expect(200);
      expect(saved.body).toEqual(response.body);
    });

    it('keep the chosen colors, and null brings back the default', async () => {
      const chosen = { mainColor: '#7c3aed', secondaryColor: '#b45309' };
      const changed = await change(PREFERENCES, chosen).expect(200);
      expect(changed.body).toMatchObject(chosen);

      await change(PREFERENCES, { mainColor: null }).expect(200);
      const saved = await testApp.get(PREFERENCES, token).expect(200);
      expect(saved.body).toMatchObject({ ...chosen, mainColor: null });
    });

    it.each([
      ['theme', 'BLUE'],
      ['language', 'fr'],
      ['defaultSort', 'RANDOM'],
      ['notifyOnComment', 'no'],
      ['notifyOnVote', 'no'],
      ['notifyOnStatusChange', 'no'],
      ['notifyOnAccountDeletion', 'no'],
      ['defaultCategoryId', randomUUID()],
      ['defaultStatusId', randomUUID()],
      ['mainColor', 'red'],
      ['mainColor', '#7C3AED'],
      ['secondaryColor', '#b45309;}body{display:none'],
      ['userId', randomUUID()],
    ])('reject %s = %s', async (field, value) => {
      const response = await change(PREFERENCES, { [field]: value });
      expect(response.status).toBe(400);
      expect(response.body).toMatchObject({ errors: [{ field }] });
    });
  });

  describe('account deletion', () => {
    async function addContent() {
      await change(PREFERENCES, { theme: 'DARK' }).expect(200);
      const categoryId = await testApp.addCategory('Bug');
      await testApp.addStatus('New', true);
      const created = await testApp
        .send('post', '/api/requests', token, {
          title: 'Keep me',
          description: 'Still useful',
          categoryId,
        })
        .expect(201);
      const { id } = created.body as { id: string };
      const path = `/api/requests/${id}`;
      await testApp.send('put', `${path}/vote`, token).expect(200);
      await testApp
        .send('post', `${path}/comments`, token, { body: 'Keep me too' })
        .expect(201);
      return path;
    }

    it('removes personal data and keeps the content', async () => {
      const path = await addContent();
      await prisma.invitation.create({ data: { email: claims.email } });
      await testApp.send('delete', ME, token).expect(204);
      expect(testApp.keycloakAccounts.remove).toHaveBeenCalledWith(claims.sub);

      const viewer = await testApp.tokens.issue(testApp.newClaims());
      const details = await testApp.get(path, viewer).expect(200);
      expect(details.body).toMatchObject({
        title: 'Keep me',
        author: { displayName: 'Deleted user', avatarUrl: null },
        voteCount: 0,
        commentCount: 1,
      });
      const { email } = claims;
      expect(await prisma.user.count({ where: { email } })).toBe(0);
      expect(await prisma.invitation.count({ where: { email } })).toBe(0);
      expect(await prisma.userPreferences.count()).toBe(0);
    });

    it('does not create a new profile from the old token', async () => {
      await testApp.send('delete', ME, token).expect(204);
      testApp.keycloakAccounts.exists.mockResolvedValueOnce(false);
      await testApp.get(ME, token).expect(401);
      const where = { email: claims.email };
      expect(await prisma.user.count({ where })).toBe(0);
    });

    it('changes nothing when Keycloak cannot be reached', async () => {
      const path = await addContent();
      testApp.keycloakAccounts.remove.mockRejectedValueOnce(
        new ServiceUnavailableException('Please try again.'),
      );
      await testApp.send('delete', ME, token).expect(503);

      const details = await testApp.get(path, token).expect(200);
      expect(details.body).toMatchObject({
        author: { displayName: 'Test Person' },
        hasVoted: true,
      });
    });
  });
});
