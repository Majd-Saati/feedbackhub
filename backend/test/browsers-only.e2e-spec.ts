import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configure-app';

const PATH = '/api/bootstrap';

describe('Browsers only', () => {
  let app: NestExpressApplication;
  let server: App;
  let webOrigin: string;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication<NestExpressApplication>({
      logger: false,
    });
    const config = app.get(ConfigService);
    config.set('BROWSERS_ONLY', true);
    webOrigin = config.getOrThrow('WEB_ORIGIN');
    configureApp(app);
    await app.init();
    server = app.getHttpServer();
  });

  afterAll(() => app.close());

  it('refuses a script, even one that names a browser', async () => {
    const response = await request(server)
      .get(PATH)
      .set('User-Agent', 'Mozilla/5.0 Chrome/140.0')
      .set('Origin', webOrigin)
      .expect(403);
    expect(response.body).toEqual({
      status: 403,
      code: 'BROWSER_REQUIRED',
      message: 'Only web browsers can use this API.',
    });
    expect(response.headers['access-control-allow-origin']).toBe(webOrigin);
  });

  it('still asks a browser to sign in', () =>
    request(server).get(PATH).set('Sec-Fetch-Site', 'same-site').expect(401));

  it('answers the permission check of a browser', () =>
    request(server)
      .options(PATH)
      .set('Origin', webOrigin)
      .set('Access-Control-Request-Method', 'GET')
      .expect(204));

  it('keeps health checks open', () =>
    request(server).get('/health/live').expect(200));
});
