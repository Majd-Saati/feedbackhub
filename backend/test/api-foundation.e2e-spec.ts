import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { Type } from 'class-transformer';
import { IsInt, IsNotEmpty, ValidateNested } from 'class-validator';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { Public } from '../src/auth/auth.decorators';
import { configureApp } from '../src/configure-app';
import { PrismaService } from '../src/database/prisma.service';

class ChildDto {
  @IsNotEmpty({ message: 'Enter a name.' })
  name!: string;
}

class SampleDto {
  @IsNotEmpty({ message: 'Enter a title.' })
  title!: string;

  @ValidateNested()
  @Type(() => ChildDto)
  child!: ChildDto;
}

class PageDto {
  @Type(() => Number)
  @IsInt({ message: 'Enter a whole number.' })
  page!: number;
}

@Public()
@Controller('sample')
class SampleController {
  constructor(private readonly prisma: PrismaService) {}

  @Post()
  create(@Body() body: SampleDto) {
    return body;
  }

  @Get('page')
  page(@Query() query: PageDto) {
    return { page: query.page, type: typeof query.page };
  }

  @Get('crash')
  crash() {
    throw new Error('secret internal detail');
  }

  @Get('missing')
  missing() {
    return this.prisma.user.findUniqueOrThrow({
      where: { email: 'nobody@feedbackhub.test' },
    });
  }
}

describe('API foundation', () => {
  let app: NestExpressApplication;
  let server: App;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [SampleController],
    }).compile();
    app = module.createNestApplication<NestExpressApplication>({
      logger: false,
    });
    configureApp(app);
    await app.init();
    server = app.getHttpServer();
  });

  afterAll(() => app.close());

  it('reports that the process and the database are healthy', async () => {
    await request(server).get('/health/live').expect(200, { status: 'ok' });
    await request(server).get('/health/ready').expect(200, { status: 'ok' });
  });

  it('reports 503 when the database is not reachable', async () => {
    const query = jest
      .spyOn(app.get(PrismaService), '$queryRaw')
      .mockRejectedValueOnce(new Error('connection refused'));
    await request(server).get('/health/ready').expect(503, {
      status: 503,
      code: 'SERVICE_UNAVAILABLE',
      message: 'The database is not reachable.',
    });
    query.mockRestore();
  });

  it('keeps answers and errors out of shared caches', async () => {
    const answer = await request(server).get('/api/sample/page?page=2');
    const error = await request(server).get('/api/sample/crash');
    for (const { headers } of [answer, error]) {
      expect(headers['cache-control']).toBe('private, no-cache');
    }
  });

  it('confirms an unchanged answer without sending it again', async () => {
    const path = '/api/sample/page?page=2';
    const { headers } = await request(server).get(path).expect(200);
    const response = await request(server)
      .get(path)
      .set('If-None-Match', headers.etag)
      .expect(304);
    expect(response.text).toBe('');
  });

  it('lists every invalid field, including nested and unknown ones', async () => {
    const response = await request(server)
      .post('/api/sample')
      .send({ title: '', child: { name: '' }, isAdmin: true })
      .expect(400);
    expect(response.body).toEqual({
      status: 400,
      code: 'VALIDATION_FAILED',
      message: 'Some fields need your attention.',
      errors: expect.arrayContaining([
        { field: 'title', message: 'Enter a title.' },
        { field: 'child.name', message: 'Enter a name.' },
        { field: 'isAdmin', message: 'This field is not allowed.' },
      ]) as unknown,
    });
  });

  it('converts query values to their declared type', () =>
    request(server)
      .get('/api/sample/page?page=2')
      .expect(200, { page: 2, type: 'number' }));

  it('rejects a malformed JSON body', async () => {
    const response = await request(server)
      .post('/api/sample')
      .set('Content-Type', 'application/json')
      .send('{"title":')
      .expect(400);
    expect(response.body).toMatchObject({ status: 400, code: 'BAD_REQUEST' });
  });

  it('rejects a request that is too large', () =>
    request(server)
      .post('/api/sample')
      .send({ title: 'x'.repeat(200_000) })
      .expect(413, {
        status: 413,
        code: 'PAYLOAD_TOO_LARGE',
        message: 'The request is too large.',
      }));

  it('returns the shared error shape for unknown addresses', async () => {
    const response = await request(server).get('/api/unknown').expect(404);
    expect(response.body).toMatchObject({ status: 404, code: 'NOT_FOUND' });
  });

  it('turns a missing database record into 404', () =>
    request(server).get('/api/sample/missing').expect(404, {
      status: 404,
      code: 'NOT_FOUND',
      message: 'This no longer exists.',
    }));

  it('hides internal details of unexpected errors', async () => {
    const response = await request(server).get('/api/sample/crash').expect(500);
    expect(response.body).toMatchObject({
      status: 500,
      code: 'INTERNAL_ERROR',
    });
    expect(response.text).not.toContain('secret');
  });

  it('allows only the configured website to call it from a browser', async () => {
    const response = await request(server)
      .get('/health/live')
      .set('Origin', 'https://other.example');
    expect(response.headers['access-control-allow-origin']).not.toBe(
      'https://other.example',
    );
  });

  it('publishes the OpenAPI document', async () => {
    const response = await request(server).get('/api/openapi.json').expect(200);
    expect(response.body).toMatchObject({ info: { title: 'FeedbackHub API' } });
  });
});
