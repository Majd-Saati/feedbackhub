import request from 'supertest';
import { Language } from '../src/settings/setting-definitions';
import { createTestApp } from './support/test-app';
import type { TestApp } from './support/test-app';

const PATH = '/api/bootstrap';

describe('Startup request', () => {
  let testApp: TestApp;

  beforeAll(async () => {
    testApp = await createTestApp('bootstrap-e2e.test');
  });

  beforeEach(() => testApp.useSettings({}));

  afterEach(async () => {
    jest.restoreAllMocks();
    await testApp.removeTestUsers();
  });

  afterAll(() => testApp.app.close());

  it('requires sign-in', () => request(testApp.server).get(PATH).expect(401));

  it('returns everything a new user needs', async () => {
    const claims = testApp.newClaims();
    const token = await testApp.tokens.issue(claims);
    const response = await testApp.get(PATH, token).expect(200);

    expect(response.body).toEqual({
      user: {
        id: expect.any(String) as unknown,
        email: claims.email,
        displayName: 'Test Person',
        avatarUrl: null,
        isAdmin: false,
      },
      preferences: {
        theme: 'SYSTEM',
        language: 'en',
        defaultSort: 'NEWEST',
        notifyOnComment: true,
        notifyOnVote: true,
        notifyOnStatusChange: true,
        notifyOnAccountDeletion: true,
        defaultCategoryId: null,
        defaultStatusId: null,
        mainColor: null,
        secondaryColor: null,
        customized: [],
      },
      settings: { commentsRequireApproval: false, features: { voting: true } },
      taxonomy: {
        categories: expect.any(Array) as unknown,
        statuses: expect.any(Array) as unknown,
      },
    });
  });

  it('reflects admin changes, but keeps the choices of the user', async () => {
    const claims = testApp.newClaims();
    const token = await testApp.tokens.issue(claims);
    await testApp.get(PATH, token).expect(200);
    await testApp.prisma.user.update({
      where: { email: claims.email },
      data: {
        preferences: { create: { theme: 'LIGHT', mainColor: '#7c3aed' } },
      },
    });
    testApp.useSettings({
      'preferences.theme': 'DARK',
      'preferences.language': Language.Arabic,
      'features.voting': false,
    });

    const response = await testApp.get(PATH, token).expect(200);
    expect(response.body).toMatchObject({
      preferences: {
        theme: 'LIGHT',
        language: 'ar',
        mainColor: '#7c3aed',
        secondaryColor: null,
        customized: ['theme'],
      },
      settings: { features: { voting: false } },
    });
  });

  it('includes retired categories and marks them', async () => {
    const category = await testApp.prisma.category.create({
      data: { name: 'Bootstrap test, retired', isActive: false },
    });
    try {
      const token = await testApp.tokens.issue(testApp.newClaims());
      const response = await testApp.get(PATH, token).expect(200);
      const { id, name } = category;
      expect(response.body).toMatchObject({
        taxonomy: {
          categories: expect.arrayContaining([
            { id, name, isActive: false },
          ]) as unknown,
        },
      });
    } finally {
      await testApp.prisma.category.delete({ where: { id: category.id } });
    }
  });
});
