import { randomUUID } from 'node:crypto';
import { Controller, Get } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { AdminOnly } from '../src/auth/auth.decorators';
import { TOKEN_KEYS } from '../src/auth/token-verifier';
import { configureApp } from '../src/configure-app';
import { PrismaService } from '../src/database/prisma.service';
import { RegistrationPolicy } from '../src/settings/setting-definitions';
import { SettingsService } from '../src/settings/settings.service';
import { createTokenIssuer } from './support/test-tokens';

const ISSUER = 'http://localhost:8080/realms/feedbackhub';
const AUDIENCE = 'feedbackhub-api';
const TEST_DOMAIN = 'auth-e2e.test';

@Controller('admin-sample')
class AdminSampleController {
  @AdminOnly()
  @Get()
  read() {
    return { ok: true };
  }
}

describe('Authentication and registration', () => {
  let app: NestExpressApplication;
  let server: App;
  let prisma: PrismaService;
  let tokens: Awaited<ReturnType<typeof createTokenIssuer>>;

  beforeAll(async () => {
    tokens = await createTokenIssuer({ issuer: ISSUER, audience: AUDIENCE });
    const module = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [AdminSampleController],
    })
      .overrideProvider(TOKEN_KEYS)
      .useValue(tokens.keys)
      .compile();
    app = module.createNestApplication<NestExpressApplication>({
      logger: false,
    });
    configureApp(app);
    await app.init();
    server = app.getHttpServer();
    prisma = app.get(PrismaService);
  });

  afterEach(async () => {
    jest.restoreAllMocks();
    const where = { email: { endsWith: `@${TEST_DOMAIN}` } };
    await prisma.invitation.deleteMany({ where });
    await prisma.user.deleteMany({ where });
  });

  afterAll(() => app.close());

  function newClaims(changes: Record<string, unknown> = {}) {
    const id = randomUUID();
    return {
      sub: id,
      email: `${id}@${TEST_DOMAIN}`,
      email_verified: true,
      name: 'Test Person',
      ...changes,
    };
  }

  const adminRole = { realm_access: { roles: ['admin'] } };

  const get = (path: string, token: string) =>
    request(server).get(path).set('Authorization', `Bearer ${token}`);

  function usePolicy(policy: RegistrationPolicy, domains: string[] = []) {
    jest
      .spyOn(app.get(SettingsService), 'get')
      .mockImplementation((key) =>
        Promise.resolve(key === 'registration.policy' ? policy : domains),
      );
  }

  describe('token', () => {
    it('is required', async () => {
      const response = await request(server).get('/api/users/me').expect(401);
      expect(response.body).toMatchObject({ code: 'UNAUTHENTICATED' });
      expect(response.headers['www-authenticate']).toBe('Bearer');
    });

    it('is rejected when it is not a token', () =>
      get('/api/users/me', 'not-a-token').expect(401));

    it('is rejected when signed with another key', async () =>
      get('/api/users/me', await tokens.forge(newClaims())).expect(401));

    it.each([
      ['it has expired', { expiresAt: 1 }],
      ['it was issued for another application', { audience: 'other-api' }],
      ['it came from another issuer', { issuer: 'http://evil.test' }],
    ])('is rejected when %s', async (_, options) => {
      const token = await tokens.issue(newClaims(), options);
      await get('/api/users/me', token).expect(401);
    });

    it('is rejected when it is unsigned', async () => {
      const encode = (value: object) =>
        Buffer.from(JSON.stringify(value)).toString('base64url');
      const body = {
        ...newClaims(adminRole),
        iss: ISSUER,
        aud: AUDIENCE,
        exp: Math.floor(Date.now() / 1000) + 300,
      };
      const token = `${encode({ alg: 'none' })}.${encode(body)}.`;
      await get('/api/users/me', token).expect(401);
    });

    it('is refused until the email is confirmed', async () => {
      const token = await tokens.issue(newClaims({ email_verified: false }));
      const response = await get('/api/users/me', token).expect(403);
      expect(response.body).toMatchObject({ code: 'EMAIL_NOT_VERIFIED' });
    });
  });

  describe('admin routes', () => {
    it('are closed to visitors and regular users', async () => {
      await request(server).get('/api/admin-sample').expect(401);
      const response = await get(
        '/api/admin-sample',
        await tokens.issue(newClaims()),
      ).expect(403);
      expect(response.body).toMatchObject({ code: 'FORBIDDEN' });
    });

    it('are open to admins', async () =>
      get('/api/admin-sample', await tokens.issue(newClaims(adminRole))).expect(
        200,
      ));
  });

  describe('first sign-in', () => {
    beforeEach(() => usePolicy(RegistrationPolicy.Open));

    it('creates a local profile', async () => {
      const claims = newClaims();
      const response = await get(
        '/api/users/me',
        await tokens.issue(claims),
      ).expect(200);
      expect(response.body).toMatchObject({
        email: claims.email,
        displayName: 'Test Person',
        isAdmin: false,
      });
    });

    it('creates one profile when requests arrive together', async () => {
      const claims = newClaims();
      const token = await tokens.issue(claims);
      const responses = await Promise.all(
        Array.from({ length: 5 }, () => get('/api/users/me', token)),
      );
      expect(responses.map(({ status }) => status)).toEqual(Array(5).fill(200));
      const { email } = claims;
      expect(await prisma.user.count({ where: { email } })).toBe(1);
    });

    it('does not hand over an account that has the same email', async () => {
      const claims = newClaims();
      await get('/api/users/me', await tokens.issue(claims)).expect(200);

      const other = await tokens.issue({ ...claims, sub: randomUUID() });
      const response = await get('/api/users/me', other).expect(409);
      expect(response.body).toMatchObject({ code: 'EMAIL_ALREADY_USED' });
    });

    it('follows an email change made in Keycloak', async () => {
      const claims = newClaims();
      await get('/api/users/me', await tokens.issue(claims)).expect(200);

      const email = `changed-${claims.email}`;
      const token = await tokens.issue({ ...claims, email });
      await get('/api/users/me', token).expect(200);
      expect(await prisma.user.count({ where: { email } })).toBe(1);
    });
  });

  describe('registration policy', () => {
    it('refuses new users without an invitation', async () => {
      usePolicy(RegistrationPolicy.InviteOnly);
      const claims = newClaims();
      const response = await get(
        '/api/users/me',
        await tokens.issue(claims),
      ).expect(403);
      expect(response.body).toMatchObject({ code: 'REGISTRATION_NOT_ALLOWED' });
      const { email } = claims;
      expect(await prisma.user.count({ where: { email } })).toBe(0);
    });

    it('accepts an invited user and closes the invitation', async () => {
      usePolicy(RegistrationPolicy.InviteOnly);
      const claims = newClaims();
      const { email } = claims;
      await prisma.invitation.create({ data: { email } });

      await get('/api/users/me', await tokens.issue(claims)).expect(200);
      const invitation = await prisma.invitation.findUniqueOrThrow({
        where: { email },
      });
      expect(invitation.acceptedAt).not.toBeNull();
    });

    it('accepts only the allowed email domains', async () => {
      const token = await tokens.issue(newClaims());
      usePolicy(RegistrationPolicy.RestrictedDomains, ['company.test']);
      await get('/api/users/me', token).expect(403);
      usePolicy(RegistrationPolicy.RestrictedDomains, [TEST_DOMAIN]);
      await get('/api/users/me', token).expect(200);
    });

    it('does not affect existing users when it becomes stricter', async () => {
      const token = await tokens.issue(newClaims());
      usePolicy(RegistrationPolicy.Open);
      await get('/api/users/me', token).expect(200);
      usePolicy(RegistrationPolicy.InviteOnly);
      await get('/api/users/me', token).expect(200);
    });
  });
});
