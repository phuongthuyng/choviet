import 'reflect-metadata';
import { resolve } from 'node:path';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module.js';
import type { AppConfig } from './config.js';
import { ErrorFilter, checkOrigin } from './modules/platform/index.js';

export async function createApp(config: AppConfig): Promise<NestExpressApplication> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule.register(config), {
    bufferLogs: true,
    abortOnError: false,
  });
  const logger = app.get(Logger);
  app.useLogger(logger);
  app.disable('x-powered-by');
  app.set('trust proxy', 'loopback, uniquelocal');
  app.useStaticAssets(resolve(config.STORAGE_DIR), {
    prefix: '/media/',
    index: false,
    immutable: true,
    maxAge: '365d',
  });
  app.use(cookieParser());
  app.use(checkOrigin(config.WEB_ORIGINS));
  app.useGlobalFilters(new ErrorFilter(logger));
  app.enableShutdownHooks();
  return app;
}
