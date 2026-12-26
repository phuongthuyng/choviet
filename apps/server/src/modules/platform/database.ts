import { Inject, Injectable, type OnApplicationShutdown } from '@nestjs/common';
import { Prisma, type PrismaClient, createPrismaClient } from '@choviet/db';
import { APP_CONFIG, type AppConfig } from '../../config.js';

export type Tx = Prisma.TransactionClient;

@Injectable()
export class Database implements OnApplicationShutdown {
  readonly client: PrismaClient;

  constructor(@Inject(APP_CONFIG) config: AppConfig) {
    this.client = createPrismaClient(config.DATABASE_URL);
  }

  async onApplicationShutdown() {
    await this.client.$disconnect();
  }
}

export function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
}
