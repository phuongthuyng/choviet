import { type DynamicModule, Global, Module } from '@nestjs/common';
import { APP_CONFIG, type AppConfig } from '../../config.js';
import { AuditLog } from './audit-log.js';
import { Database } from './database.js';
import { FileStorage } from './file-storage.js';

@Global()
@Module({})
export class PlatformModule {
  static register(config: AppConfig): DynamicModule {
    return {
      module: PlatformModule,
      providers: [{ provide: APP_CONFIG, useValue: config }, Database, AuditLog, FileStorage],
      exports: [APP_CONFIG, Database, AuditLog, FileStorage],
    };
  }
}
