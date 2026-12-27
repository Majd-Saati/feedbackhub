import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import { browsersOnly } from './common/browsers-only';
import { ApiExceptionFilter } from './common/errors/api-exception.filter';
import { ValidationFailedException } from './common/validation/validation-failed.exception';
import { Environment, NodeEnvironment } from './config/environment';

/** Shared by the real server and the tests, so both behave the same. */
export function configureApp(app: NestExpressApplication) {
  const config = app.get<ConfigService<Environment, true>>(ConfigService);

  app.use(helmet());
  app.use(preventSharedCaching);
  app.enableCors({ origin: config.get('WEB_ORIGIN', { infer: true }) });
  // After CORS, so the web app can read the error. Health checks stay open.
  if (config.get('BROWSERS_ONLY', { infer: true })) {
    app.use('/api', browsersOnly);
  }
  app.enableShutdownHooks();
  app.setGlobalPrefix('api', { exclude: ['health/live', 'health/ready'] });

  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
      stopAtFirstError: true,
      exceptionFactory: (errors) =>
        ValidationFailedException.fromValidationErrors(errors),
    }),
  );
  app.useGlobalFilters(new ApiExceptionFilter());

  if (config.get('NODE_ENV', { infer: true }) !== NodeEnvironment.Production) {
    setUpApiDocs(app);
  }
}

/**
 * Answers depend on who asks. Only the user's own browser may keep one, and it
 * has to check with the API before using it again.
 */
function preventSharedCaching(
  _: Request,
  response: Response,
  next: NextFunction,
) {
  response.setHeader('Cache-Control', 'private, no-cache');
  next();
}

/** Interactive docs at /api/docs, and the OpenAPI file at /api/openapi.json. */
function setUpApiDocs(app: NestExpressApplication) {
  const document = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle('FeedbackHub API')
      .setDescription(
        'Every error uses the same body: status, code, message and, for invalid input, a list of fields.',
      )
      .setVersion('1.0')
      .addBearerAuth()
      .addSecurityRequirements('bearer')
      .build(),
  );
  SwaggerModule.setup('api/docs', app, document, {
    jsonDocumentUrl: 'api/openapi.json',
  });
}
