import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';

/**
 * Global HTTP configuration shared by main.ts and the e2e tests, so the tests
 * exercise exactly the same validation, security headers and error format.
 */
export function configureApp(app: NestExpressApplication) {
  // Allow base64 data URLs for past-paper uploads (~4MB file -> ~5.5MB JSON).
  app.useBodyParser('json', { limit: '10mb' });
  app.useBodyParser('urlencoded', { limit: '1mb', extended: true });

  const configService = app.get(ConfigService);
  const isProduction = configService.get('app.nodeEnv') === 'production';

  app.setGlobalPrefix(configService.get<string>('app.apiPrefix') || 'api');

  // CORS: explicit allow-list (comma-separated CORS_ORIGIN), never "*".
  const allowedOrigins = (configService.get<string>('app.corsOrigin') || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  app.enableCors({
    origin: (origin, callback) => {
      // Non-browser clients (Postman, curl) send no Origin header.
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
      return callback(null, false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
  });

  // Security headers. Swagger UI needs inline scripts, so CSP is relaxed only outside production.
  app.use(helmet({ contentSecurityPolicy: isProduction ? undefined : false }));
  app.getHttpAdapter().getInstance().disable('x-powered-by');

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // strip properties without decorators
      forbidNonWhitelisted: true, // ...and reject requests that send them
      transform: true,
      transformOptions: { enableImplicitConversion: true },
      stopAtFirstError: false,
    }),
  );

  app.useGlobalFilters(new AllExceptionsFilter());
  return { configService, isProduction };
}
