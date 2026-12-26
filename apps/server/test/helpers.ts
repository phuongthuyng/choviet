import { randomBytes, randomUUID } from 'node:crypto';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { User } from '@choviet/contracts';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request, { type Test } from 'supertest';
import { inject } from 'vitest';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/create-app.js';
import { Database } from '../src/modules/platform/index.js';

export const ORIGIN = 'http://localhost:3100';
export const PASSWORD = 'correct-horse-battery';

export async function startApp() {
  const app = await createApp(
    loadConfig({
      NODE_ENV: 'test',
      DATABASE_URL: inject('databaseUrl'),
      AUTH_SECRET: randomBytes(32).toString('hex'),
      STORAGE_DIR: mkdtempSync(join(tmpdir(), 'choviet-')),
      WEB_ORIGINS: ORIGIN,
    }),
  );
  await app.init();
  return { app, db: app.get(Database).client };
}

export function cookiesOf(response: { headers: Record<string, unknown> }): Record<string, string> {
  const lines = (response.headers['set-cookie'] ?? []) as string[];
  return Object.fromEntries(
    lines.map((line) => line.split(';')[0]!.split(/=(.*)/s).slice(0, 2) as [string, string]),
  );
}

export class Client {
  cookies: Record<string, string> = {};
  user!: User;

  constructor(private readonly app: NestExpressApplication) {}

  static async signUp(app: NestExpressApplication): Promise<Client> {
    const client = new Client(app);
    const response = await client
      .post('/v1/auth/register')
      .send({ email: `${randomUUID()}@example.com`, password: PASSWORD, fullName: 'Người Thử' })
      .expect(201);
    client.adopt(response);
    client.user = response.body as User;
    return client;
  }

  adopt(response: { headers: Record<string, unknown> }) {
    this.cookies = { ...this.cookies, ...cookiesOf(response) };
  }

  get(path: string): Test {
    return this.prepare(request(this.app.getHttpServer()).get(path));
  }

  post(path: string): Test {
    return this.prepare(request(this.app.getHttpServer()).post(path));
  }

  put(path: string): Test {
    return this.prepare(request(this.app.getHttpServer()).put(path));
  }

  delete(path: string): Test {
    return this.prepare(request(this.app.getHttpServer()).delete(path));
  }

  private prepare(test: Test): Test {
    const cookie = Object.entries(this.cookies)
      .map(([name, value]) => `${name}=${value}`)
      .join('; ');
    if (cookie) test.set('Cookie', cookie);
    if (this.cookies.cv_csrf) test.set('X-CSRF-Token', this.cookies.cv_csrf);
    return test;
  }
}
