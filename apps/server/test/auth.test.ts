import type { NestExpressApplication } from '@nestjs/platform-express';
import type { PrismaClient } from '@choviet/db';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Client, ORIGIN, PASSWORD, startApp } from './helpers.js';

let app: NestExpressApplication;
let db: PrismaClient;

beforeAll(async () => ({ app, db } = await startApp()));
afterAll(() => app.close());

describe('register and login', () => {
  it('stores a hash, never the password', async () => {
    const client = await Client.signUp(app);
    const row = await db.user.findUniqueOrThrow({ where: { id: client.user.id } });
    expect(row.passwordHash).toMatch(/^\$argon2id\$/);
    expect(row.passwordHash).not.toContain(PASSWORD);
  });

  it('treats emails as case-insensitive', async () => {
    const { user } = await Client.signUp(app);
    const email = user.email.toUpperCase();
    await new Client(app).post('/v1/auth/login').send({ email, password: PASSWORD }).expect(200);
    const response = await new Client(app)
      .post('/v1/auth/register')
      .send({ email, password: PASSWORD, fullName: 'Trùng' })
      .expect(409);
    expect(response.body.error.code).toBe('EMAIL_TAKEN');
  });

  it('gives the same answer for a wrong password and an unknown email', async () => {
    const { user } = await Client.signUp(app);
    const login = (email: string) =>
      new Client(app)
        .post('/v1/auth/login')
        .send({ email, password: 'wrong-password' })
        .expect(401);
    const [known, unknown] = await Promise.all([login(user.email), login('nobody@example.com')]);
    expect(known.body).toEqual(unknown.body);
  });

  it('reports which fields are invalid', async () => {
    const response = await new Client(app)
      .post('/v1/auth/register')
      .send({ email: 'nope', password: 'short', fullName: '' })
      .expect(400);
    expect(Object.keys(response.body.error.details.fields).sort()).toEqual([
      'email',
      'fullName',
      'password',
    ]);
  });

  it('cannot be used to set a platform role', async () => {
    const response = await new Client(app)
      .post('/v1/auth/register')
      .send({
        email: 'sneaky@example.com',
        password: PASSWORD,
        fullName: 'S',
        platformRole: 'admin',
      })
      .expect(201);
    expect(response.body.platformRole).toBeNull();
  });
});

describe('sessions', () => {
  it('requires a login', async () => {
    await new Client(app).get('/v1/auth/me').expect(401);
  });

  it('rejects a tampered access token', async () => {
    const client = await Client.signUp(app);
    const [header, , signature] = client.cookies.cv_access!.split('.');
    const payload = Buffer.from(JSON.stringify({ sid: 'x', exp: 9999999999 })).toString(
      'base64url',
    );
    client.cookies.cv_access = `${header}.${payload}.${signature}`;
    await client.get('/v1/auth/me').expect(401);
  });

  it('rotates the refresh token', async () => {
    const client = await Client.signUp(app);
    const before = client.cookies.cv_refresh;
    client.adopt(await client.post('/v1/auth/refresh').expect(204));
    expect(client.cookies.cv_refresh).not.toBe(before);
    await client.get('/v1/auth/me').expect(200);
    await client.post('/v1/auth/refresh').expect(204);
  });

  it('revokes the whole session when a refresh token is used twice', async () => {
    const client = await Client.signUp(app);
    const stolen = { ...client.cookies };
    client.adopt(await client.post('/v1/auth/refresh').expect(204));

    const thief = new Client(app);
    thief.cookies = stolen;
    await thief.post('/v1/auth/refresh').expect(401);

    await client.get('/v1/auth/me').expect(401);
    await client.post('/v1/auth/refresh').expect(401);
  });

  it('lets only one of several concurrent refreshes succeed', async () => {
    const client = await Client.signUp(app);
    const responses = await Promise.all(
      Array.from({ length: 10 }, () => client.post('/v1/auth/refresh')),
    );
    expect(responses.filter((response) => response.status === 204)).toHaveLength(1);
  });

  it('stops working immediately after logout', async () => {
    const client = await Client.signUp(app);
    await client.post('/v1/auth/logout').expect(204);
    await client.get('/v1/auth/me').expect(401);
    await client.post('/v1/auth/refresh').expect(401);
  });

  it('lists devices and revokes another one', async () => {
    const phone = await Client.signUp(app);
    const laptop = new Client(app);
    laptop.adopt(
      await laptop
        .post('/v1/auth/login')
        .send({ email: phone.user.email, password: PASSWORD })
        .expect(200),
    );

    const { body } = await laptop.get('/v1/auth/sessions').expect(200);
    expect(body).toHaveLength(2);
    const other = body.find((session: { current: boolean }) => !session.current);
    await laptop.delete(`/v1/auth/sessions/${other.id}`).expect(204);

    await phone.get('/v1/auth/me').expect(401);
    await laptop.get('/v1/auth/me').expect(200);
  });

  it("R13: another user's session looks like it does not exist", async () => {
    const [victim, attacker] = await Promise.all([Client.signUp(app), Client.signUp(app)]);
    const { body } = await victim.get('/v1/auth/sessions').expect(200);
    await attacker.delete(`/v1/auth/sessions/${body[0].id}`).expect(404);
    await victim.get('/v1/auth/me').expect(200);
  });
});

describe('cross-site protection', () => {
  it('rejects a write without the CSRF token', async () => {
    const client = await Client.signUp(app);
    await client.post('/v1/auth/logout').set('X-CSRF-Token', '').expect(403);
    await client.get('/v1/auth/me').expect(200);
  });

  it("rejects another session's CSRF token", async () => {
    const [a, b] = await Promise.all([Client.signUp(app), Client.signUp(app)]);
    await a.post('/v1/auth/logout').set('X-CSRF-Token', b.cookies.cv_csrf!).expect(403);
  });

  it('rejects writes from unknown origins only', async () => {
    const client = await Client.signUp(app);
    await client.post('/v1/auth/refresh').set('Origin', 'https://evil.example').expect(403);
    await client.post('/v1/auth/refresh').set('Origin', ORIGIN).expect(204);
  });
});
