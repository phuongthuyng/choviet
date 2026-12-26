import type { NestExpressApplication } from '@nestjs/platform-express';
import type { PrismaClient } from '@choviet/db';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { slugify } from '../src/modules/shop/slug.js';
import { Client, startApp } from './helpers.js';

let app: NestExpressApplication;
let db: PrismaClient;

beforeAll(async () => ({ app, db } = await startApp()));
afterAll(() => app.close());

async function staff(platformRole: string): Promise<Client> {
  const client = await Client.signUp(app);
  await db.user.update({ where: { id: client.user.id }, data: { platformRole } });
  return client;
}

async function openShop(owner: Client, name = 'Gốm Bát Tràng') {
  const { body } = await owner.post('/v1/shops').send({ name }).expect(201);
  return body as { id: string; slug: string; status: string; role: string };
}

describe('opening a shop', () => {
  it.each([
    ['Đồ Gỗ Thủ Đức', 'do-go-thu-duc'],
    ['  Cà phê -- Buôn Ma Thuột! ', 'ca-phe-buon-ma-thuot'],
  ])('turns %j into a slug', (name, slug) => expect(slugify(name)).toBe(slug));

  it('starts pending with the opener as owner', async () => {
    const shop = await openShop(await Client.signUp(app));
    expect(shop).toMatchObject({ status: 'pending', role: 'owner' });
  });

  it('gives shops with the same name different slugs', async () => {
    const owner = await Client.signUp(app);
    const shops = await Promise.all([openShop(owner, 'Trùng Tên'), openShop(owner, 'Trùng Tên')]);
    expect(new Set(shops.map((shop) => shop.slug)).size).toBe(2);
  });

  it('R13: outsiders get 404 for a shop they do not belong to', async () => {
    const [owner, outsider] = await Promise.all([Client.signUp(app), Client.signUp(app)]);
    const shop = await openShop(owner);
    await owner.get(`/v1/shops/${shop.id}`).expect(200);
    await outsider.get(`/v1/shops/${shop.id}`).expect(404);
    expect((await outsider.get('/v1/shops/mine').expect(200)).body).toEqual([]);
  });
});

describe('reviewing a shop', () => {
  it.each(['support', 'accountant'])('R13: hides review from the %s role', async (role) => {
    const client = await staff(role);
    await client.get('/v1/admin/shops').expect(404);
  });

  it('R13: an owner cannot approve their own shop', async () => {
    const owner = await Client.signUp(app);
    const shop = await openShop(owner);
    await owner.post(`/v1/admin/shops/${shop.id}/approve`).expect(404);
    expect((await owner.get(`/v1/shops/${shop.id}`)).body.status).toBe('pending');
  });

  it('R14: records who rejected a shop and why', async () => {
    const moderator = await staff('moderator');
    const owner = await Client.signUp(app);
    const shop = await openShop(owner);
    const reason = 'Tên Shop trùng thương hiệu khác';
    await moderator.post(`/v1/admin/shops/${shop.id}/reject`).send({ reason }).expect(200);

    expect((await owner.get(`/v1/shops/${shop.id}`)).body).toMatchObject({
      status: 'rejected',
      reviewNote: reason,
    });
    const logs = await db.auditLog.findMany({ where: { target: `shop:${shop.id}` } });
    expect(logs).toHaveLength(1);
    expect(logs[0]).toMatchObject({
      actorId: moderator.user.id,
      action: 'shop.reject',
      metadata: { reason },
    });
  });

  it('R4: lets only one of two concurrent reviewers decide', async () => {
    const [first, second] = await Promise.all([staff('admin'), staff('moderator')]);
    const shop = await openShop(await Client.signUp(app));
    const responses = await Promise.all([
      first.post(`/v1/admin/shops/${shop.id}/approve`),
      second.post(`/v1/admin/shops/${shop.id}/reject`).send({ reason: 'Thiếu thông tin' }),
    ]);
    expect(responses.map((response) => response.status).sort()).toEqual([200, 409]);
    expect(await db.auditLog.count({ where: { target: `shop:${shop.id}` } })).toBe(1);
  });

  it('pages through pending shops without gaps or repeats', async () => {
    const admin = await staff('admin');
    const owner = await Client.signUp(app);
    const opened: string[] = [];
    for (let i = 0; i < 5; i++) opened.push((await openShop(owner, `Trang ${i}`)).id);

    const seen: string[] = [];
    let cursor: string | null = null;
    do {
      const query: string = cursor ? `&cursor=${cursor}` : '';
      const { body } = await admin.get(`/v1/admin/shops?limit=2${query}`).expect(200);
      seen.push(...body.items.map((shop: { id: string }) => shop.id));
      cursor = body.nextCursor;
    } while (cursor);

    expect(new Set(seen).size).toBe(seen.length);
    expect(seen).toEqual(expect.arrayContaining(opened));
  });
});

describe('database constraints', () => {
  it('R14: audit logs cannot be changed or deleted', async () => {
    const admin = await staff('admin');
    const log = await db.auditLog.create({
      data: { actorId: admin.user.id, action: 'test', target: 'test' },
    });
    await expect(
      db.auditLog.update({ where: { id: log.id }, data: { action: 'x' } }),
    ).rejects.toThrow();
    await expect(db.auditLog.delete({ where: { id: log.id } })).rejects.toThrow();
  });

  it('rejects unknown statuses and roles', async () => {
    const { user } = await Client.signUp(app);
    await expect(
      db.shop.create({ data: { name: 'X', slug: 'x-status', status: 'nope' } }),
    ).rejects.toThrow();
    await expect(
      db.user.update({ where: { id: user.id }, data: { platformRole: 'root' } }),
    ).rejects.toThrow();
  });
});
