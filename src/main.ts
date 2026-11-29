import 'reflect-metadata';
import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';
import { APP_CONFIG } from './config/app-config.module.js';
import type { AppConfig } from './config/env.js';

async function bootstrap() {
  try {
    process.loadEnvFile();
  } catch {
    // No .env file: rely on real environment variables (Docker, CI, PaaS).
  }

  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api/v1', { exclude: ['health'] });
  app.enableCors();
  app.enableShutdownHooks();
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );

  const swagger = new DocumentBuilder()
    .setTitle('Rental Management API')
    .setDescription('Properties, tenants, leases, rent tracking and income/expense reporting. Amounts are in kuruş.')
    .setVersion('1.0.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, swagger));

  const config = app.get<AppConfig>(APP_CONFIG);
  await app.listen(config.port);
  Logger.log(`API ready on http://localhost:${config.port}/api/v1 · docs at /docs`, 'Bootstrap');
}

void bootstrap();
