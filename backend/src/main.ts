import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { configureApp } from './app.setup';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const logger = new Logger('Bootstrap');

  const { configService, isProduction } = configureApp(app);
  app.enableShutdownHooks();

  // API documentation is a development tool; it is not exposed in production.
  if (!isProduction) {
    const config = new DocumentBuilder()
      .setTitle('UniServe API')
      .setDescription('Smart University Campus Services Platform API')
      .setVersion('1.0')
      .addBearerAuth()
      .build();
    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api/docs', app, document);
  }

  const port = configService.get('app.port');
  await app.listen(port);

  logger.log(`Application is running on: http://localhost:${port}`);
  if (!isProduction) logger.log(`API Documentation: http://localhost:${port}/api/docs`);
}

bootstrap();
