import { randomUUID } from 'node:crypto';
import type { Type } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { TOKEN_KEYS } from '../../src/auth/token-verifier';
import { configureApp } from '../../src/configure-app';
import { PrismaService } from '../../src/database/prisma.service';
import { KeycloakAccountsService } from '../../src/identity/keycloak-accounts.service';
import { MailerService } from '../../src/mail/mailer.service';
import type { Email } from '../../src/mail/mailer.service';
import { settingDefinitions } from '../../src/settings/setting-definitions';
import type {
  SettingKey,
  SettingValues,
} from '../../src/settings/setting-definitions';
import { SettingsService } from '../../src/settings/settings.service';
import { createTokenIssuer } from './test-tokens';

export const ISSUER = 'http://localhost:8080/realms/feedbackhub';
export const AUDIENCE = 'feedbackhub-api';
export const adminRole = { realm_access: { roles: ['admin'] } };

/** Starts the API with test sign-in. Each suite uses its own email domain. */
export async function createTestApp(
  emailDomain: string,
  controllers: Type[] = [],
) {
  const tokens = await createTokenIssuer({
    issuer: ISSUER,
    audience: AUDIENCE,
  });
  // Tests do not need a running Keycloak.
  const keycloakAccounts = {
    exists: jest.fn<Promise<boolean>, [string]>(() => Promise.resolve(true)),
    remove: jest.fn<Promise<void>, [string]>(() => Promise.resolve()),
  };
  const mailer = {
    send: jest.fn<Promise<void>, [Email]>(() => Promise.resolve()),
  };
  const module = await Test.createTestingModule({
    imports: [AppModule],
    controllers,
  })
    .overrideProvider(KeycloakAccountsService)
    .useValue(keycloakAccounts)
    .overrideProvider(MailerService)
    .useValue(mailer)
    .overrideProvider(TOKEN_KEYS)
    .useValue(tokens.keys)
    .compile();
  const app = module.createNestApplication<NestExpressApplication>({
    logger: false,
  });
  configureApp(app);
  await app.init();

  const server = app.getHttpServer();
  const prisma = app.get(PrismaService);

  return {
    app,
    server,
    prisma,
    tokens,
    keycloakAccounts,
    mailer,
    get: (path: string, token: string) =>
      request(server).get(path).set('Authorization', `Bearer ${token}`),
    send: (
      method: 'post' | 'put' | 'patch' | 'delete',
      path: string,
      token: string,
      body?: object,
    ) =>
      request(server)
        [method](path)
        .set('Authorization', `Bearer ${token}`)
        .send(body),
    /** Adds a request written by a new user. */
    addRequest: (categoryId: string, statusId: string) => {
      const id = randomUUID();
      return prisma.feedbackRequest.create({
        data: {
          title: 'Test request',
          description: 'Test description',
          category: { connect: { id: categoryId } },
          status: { connect: { id: statusId } },
          author: {
            create: {
              keycloakId: id,
              email: `${id}@${emailDomain}`,
              displayName: 'Author',
            },
          },
        },
      });
    },
    newClaims: (changes: Record<string, unknown> = {}) => {
      const id = randomUUID();
      return {
        sub: id,
        email: `${id}@${emailDomain}`,
        email_verified: true,
        name: 'Test Person',
        ...changes,
      };
    },
    /** Replaces the settings stored in the local database for one test. */
    useSettings: (changed: Partial<SettingValues<SettingKey>>) => {
      const defaults = Object.entries(settingDefinitions).map(
        ([key, { defaultValue }]) => [key, defaultValue] as const,
      );
      const settings = { ...Object.fromEntries(defaults), ...changed };
      jest
        .spyOn(app.get(SettingsService), 'getMany')
        .mockResolvedValue(settings as SettingValues<SettingKey>);
    },
    addCategory: async (name: string) =>
      (await prisma.category.create({ data: { name } })).id,
    addStatus: async (name: string, isDefault = false) => {
      const data = { name, color: '#123456', isDefault };
      return (await prisma.status.create({ data })).id;
    },
    /** Empties the test database between tests. */
    reset: async () => {
      jest.restoreAllMocks();
      await prisma.feedbackRequest.deleteMany();
      await prisma.category.deleteMany();
      await prisma.status.deleteMany();
      await prisma.appSetting.deleteMany();
      await prisma.invitation.deleteMany();
      await prisma.user.deleteMany();
    },
    removeTestUsers: async () => {
      const where = { email: { endsWith: `@${emailDomain}` } };
      await prisma.invitation.deleteMany({ where });
      await prisma.user.deleteMany({ where });
    },
  };
}

export type TestApp = Awaited<ReturnType<typeof createTestApp>>;
