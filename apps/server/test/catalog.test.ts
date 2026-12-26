import { randomUUID } from 'node:crypto';
import type { PrismaClient } from '@choviet/db';
import type { Page, ProductCard, ReviewProduct, SellerProduct } from '@choviet/contracts';
import type { NestExpressApplication } from '@nestjs/platform-express';
import sharp from 'sharp';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { InventoryService } from '../src/modules/inventory/index.js';
import { Client, startApp } from './helpers.js';

let app: NestExpressApplication;
let db: PrismaClient;
let moderator: Client;
let guest: Client;
let parent: { id: string; slug: string };
let leaf: { id: string; slug: string };
let picture: Buffer;

beforeAll(async () => {
  ({ app, db } = await startApp());
  guest = new Client(app);
  moderator = await Client.signUp(app);
  await db.user.update({ where: { id: moderator.user.id }, data: { platformRole: 'moderator' } });
  const slug = randomUUID();
  parent = await db.category.create({ data: { name: 'Điện tử', slug, position: 0 } });
  leaf = await db.category.create({
    data: { name: 'Tai nghe', slug: `${slug}-con`, position: 0, parentId: parent.id },
  });
  picture = await sharp({
    create: { width: 1200, height: 600, channels: 3, background: '#0b5cc2' },
  })
    .jpeg()
    .withExif({ IFD0: { Copyright: 'secret-location' } })
    .toBuffer();
});
afterAll(() => app.close());

interface Seller {
  client: Client;
  shopId: string;
  path: string;
  imageKey: string;
}

async function openShop(status = 'active'): Promise<Seller> {
  const client = await Client.signUp(app);
  const { body } = await client.post('/v1/shops').send({ name: 'Shop Thử' }).expect(201);
  await db.shop.update({ where: { id: body.id }, data: { status } });
  const path = `/v1/shops/${body.id}`;
  const image = await client.post(`${path}/images`).attach('file', picture, 'a.jpg').expect(201);
  return { client, shopId: body.id, path, imageKey: image.body.key };
}

const draft = (seller: Seller, overrides: object = {}) => ({
  name: 'Tai nghe chống ồn Q30',
  categoryId: leaf.id,
  description: 'Chống ồn chủ động, pin dùng được 40 giờ.',
  imageKeys: [seller.imageKey],
  optionNames: ['Màu'],
  skus: [
    { optionValues: ['Bạc'], priceAmount: 459_000, onHand: 10 },
    { optionValues: ['Đen'], priceAmount: 399_000, onHand: 5 },
  ],
  ...overrides,
});

async function create(seller: Seller, overrides: object = {}): Promise<SellerProduct> {
  const { body } = await seller.client
    .post(`${seller.path}/products`)
    .send(draft(seller, overrides))
    .expect(201);
  return body as SellerProduct;
}

async function publish(seller: Seller, overrides: object = {}): Promise<SellerProduct> {
  const product = await create(seller, overrides);
  await moderator.post(`/v1/admin/products/${product.id}/approve`).send({ version: 1 }).expect(204);
  return product;
}

const single = (priceAmount: number, onHand = 1) => ({
  optionNames: [],
  skus: [{ optionValues: [], priceAmount, onHand }],
});

describe('product images', () => {
  it('re-encodes uploads, limits their size and drops metadata', async () => {
    const seller = await openShop();
    const { body } = await seller.client
      .post(`${seller.path}/images`)
      .attach('file', picture, 'a.jpg')
      .expect(201);
    const full = await guest.get(body.url).buffer(true).expect(200);
    expect(full.headers['content-type']).toBe('image/webp');
    const metadata = await sharp(full.body as Buffer).metadata();
    expect(metadata).toMatchObject({ format: 'webp', width: 1000, height: 500 });
    expect(metadata.exif).toBeUndefined();
    await guest.get(body.thumbnailUrl).expect(200);
  });

  it.each([
    ['a script renamed to jpg', '<script>alert(1)</script>'],
    ['an SVG', '<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>'],
  ])('refuses %s', async (_label, content) => {
    const seller = await openShop();
    const { body } = await seller.client
      .post(`${seller.path}/images`)
      .attach('file', Buffer.from(content), 'a.jpg')
      .expect(400);
    expect(body.error.code).toBe('IMAGE_INVALID');
  });

  it('refuses files over 5 MB', async () => {
    const seller = await openShop();
    const { body } = await seller.client
      .post(`${seller.path}/images`)
      .attach('file', Buffer.alloc(5 * 1024 * 1024 + 1), 'a.jpg')
      .expect(413);
    expect(body.error.code).toBe('FILE_TOO_LARGE');
  });

  it("R13: a product cannot use another shop's image", async () => {
    const [seller, other] = await Promise.all([openShop(), openShop()]);
    await seller.client
      .post(`${seller.path}/products`)
      .send(draft(seller, { imageKeys: [other.imageKey] }))
      .expect(400);
  });
});

describe('listing a product', () => {
  it('starts pending and stays hidden from buyers', async () => {
    const product = await create(await openShop());
    expect(product).toMatchObject({ status: 'pending', skus: [{ onHand: 10 }, { onHand: 5 }] });
    await guest.get(`/v1/products/${product.id}`).expect(404);
  });

  it('needs an approved shop', async () => {
    const seller = await openShop('pending');
    const { body } = await seller.client
      .post(`${seller.path}/products`)
      .send(draft(seller))
      .expect(409);
    expect(body.error.code).toBe('SHOP_NOT_ACTIVE');
  });

  it.each([
    ['R1: a fractional price', { ...single(1000.5) }],
    ['R1: a price of zero', { ...single(0) }],
    ['negative stock', { ...single(10_000, -1) }],
    [
      'the same variant twice',
      {
        skus: ['Bạc', 'bạc'].map((value) => ({
          optionValues: [value],
          priceAmount: 10_000,
          onHand: 1,
        })),
      },
    ],
    ['a variant without a value', { skus: [{ optionValues: [], priceAmount: 10_000, onHand: 1 }] }],
    ['no images', { imageKeys: [] }],
  ])('refuses %s', async (_label, overrides) => {
    const seller = await openShop();
    const { body } = await seller.client
      .post(`${seller.path}/products`)
      .send(draft(seller, overrides))
      .expect(400);
    expect(body.error.code).toBe('VALIDATION_FAILED');
  });

  it('refuses a category that has sub-categories', async () => {
    const seller = await openShop();
    await seller.client
      .post(`${seller.path}/products`)
      .send(draft(seller, { categoryId: parent.id }))
      .expect(400);
  });

  it('R13: other sellers and shop staff cannot read or change it', async () => {
    const [seller, other] = await Promise.all([openShop(), openShop()]);
    const product = await publish(seller);
    const sku = product.skus[0]!;
    const staff = await Client.signUp(app);
    await db.shopMember.create({
      data: { shopId: seller.shopId, userId: staff.user.id, role: 'staff' },
    });

    for (const client of [other.client, staff]) {
      const path = `${seller.path}/products`;
      await client.get(path).expect(404);
      await client.post(path).send(draft(seller)).expect(404);
      await client.get(`${path}/${product.id}`).expect(404);
      await client.put(`${path}/${product.id}`).send(draft(seller)).expect(404);
      await client.post(`${path}/${product.id}/hide`).expect(404);
      const change = { priceAmount: 1_000, isActive: true };
      await client.put(`${path}/${product.id}/skus/${sku.id}`).send(change).expect(404);
    }
    // Going through the attacker's own shop must not reach the product either.
    await other.client.get(`${other.path}/products/${product.id}`).expect(404);
    await other.client
      .put(`${other.path}/products/${product.id}/skus/${sku.id}`)
      .send({ priceAmount: 1_000, isActive: true })
      .expect(404);
    await guest.get(`${seller.path}/products`).expect(401);
  });
});

describe('reviewing a product', () => {
  it('R13: sellers cannot review their own product', async () => {
    const seller = await openShop();
    const product = await create(seller);
    await seller.client.get('/v1/admin/products').expect(404);
    await seller.client
      .post(`/v1/admin/products/${product.id}/approve`)
      .send({ version: 1 })
      .expect(404);
  });

  it('R14: records who rejected a product and why', async () => {
    const seller = await openShop();
    const product = await create(seller);
    const reason = 'Ảnh không đúng sản phẩm';
    await moderator
      .post(`/v1/admin/products/${product.id}/reject`)
      .send({ version: 1, reason })
      .expect(204);
    const { body } = await seller.client.get(`${seller.path}/products/${product.id}`).expect(200);
    expect(body).toMatchObject({ status: 'rejected', reviewNote: reason });
    expect(
      await db.auditLog.findMany({ where: { target: `product:${product.id}` } }),
    ).toMatchObject([
      { actorId: moderator.user.id, action: 'product.reject', metadata: { reason, version: 1 } },
    ]);
  });

  it('cannot approve content that changed after the reviewer read it', async () => {
    const seller = await openShop();
    const product = await create(seller);
    await seller.client
      .put(`${seller.path}/products/${product.id}`)
      .send(draft(seller, { name: 'Hàng cấm trá hình' }))
      .expect(200);
    const { body } = await moderator
      .post(`/v1/admin/products/${product.id}/approve`)
      .send({ version: 1 })
      .expect(409);
    expect(body.error.code).toBe('PRODUCT_CHANGED');
    await guest.get(`/v1/products/${product.id}`).expect(404);
  });

  it('sends an approved product back to review when its content or variants change', async () => {
    const seller = await openShop();
    const [edited, extended] = [await publish(seller), await publish(seller)];
    const path = `${seller.path}/products`;
    await seller.client.put(`${path}/${edited.id}`).send(draft(seller)).expect(200);
    await seller.client
      .post(`${path}/${extended.id}/skus`)
      .send({ optionValues: ['Hồng'], priceAmount: 479_000, onHand: 3 })
      .expect(201);
    await guest.get(`/v1/products/${edited.id}`).expect(404);
    await guest.get(`/v1/products/${extended.id}`).expect(404);
  });

  it('shows the queue with the version to approve', async () => {
    const product = await create(await openShop());
    let found: ReviewProduct | undefined;
    let cursor: string | null = null;
    do {
      const { body }: { body: Page<ReviewProduct> } = await moderator
        .get(`/v1/admin/products?limit=50${cursor ? `&cursor=${cursor}` : ''}`)
        .expect(200);
      found ??= body.items.find((item) => item.id === product.id);
      cursor = body.nextCursor;
    } while (cursor);
    expect(found).toMatchObject({ version: 1, shopName: 'Shop Thử', categoryName: 'Tai nghe' });
  });
});

describe('selling', () => {
  it('hides and shows only approved products', async () => {
    const seller = await openShop();
    const product = await publish(seller);
    const path = `${seller.path}/products`;
    await seller.client.post(`${path}/${product.id}/hide`).expect(200);
    await guest.get(`/v1/products/${product.id}`).expect(404);
    await seller.client.post(`${path}/${product.id}/show`).expect(200);
    await guest.get(`/v1/products/${product.id}`).expect(200);

    const waiting = await create(seller);
    await seller.client.post(`${path}/${waiting.id}/show`).expect(409);
  });

  it('hides products of a locked shop', async () => {
    const seller = await openShop();
    const product = await publish(seller);
    await db.shop.update({ where: { id: seller.shopId }, data: { status: 'locked' } });
    await guest.get(`/v1/products/${product.id}`).expect(404);
  });

  it('keeps the lowest price in step with active variants', async () => {
    const seller = await openShop();
    const product = await publish(seller);
    const [silver, black] = product.skus;
    const path = `${seller.path}/products/${product.id}/skus`;
    const lowest = async () =>
      Number((await db.product.findUniqueOrThrow({ where: { id: product.id } })).minPriceAmount);

    expect(await lowest()).toBe(399_000);
    await seller.client
      .put(`${path}/${black!.id}`)
      .send({ priceAmount: 399_000, isActive: false })
      .expect(200);
    expect(await lowest()).toBe(459_000);
    const { body } = await seller.client
      .put(`${path}/${silver!.id}`)
      .send({ priceAmount: 459_000, isActive: false })
      .expect(409);
    expect(body.error.code).toBe('LAST_VARIANT');
    expect((await guest.get(`/v1/products/${product.id}`)).body.skus).toHaveLength(1);
  });

  it('keeps one variant active when two are switched off at the same time', async () => {
    const seller = await openShop();
    const product = await publish(seller);
    const responses = await Promise.all(
      product.skus.map((sku) =>
        seller.client
          .put(`${seller.path}/products/${product.id}/skus/${sku.id}`)
          .send({ priceAmount: sku.priceAmount, isActive: false }),
      ),
    );
    expect(responses.map((response) => response.status).sort()).toEqual([200, 409]);
  });
});

describe('stock', () => {
  const setStock = (seller: Seller, product: SellerProduct, expected: number, onHand: number) => {
    const sku = product.skus[0]!;
    return seller.client.put(`${seller.path}/products/${product.id}/skus/${sku.id}`).send({
      priceAmount: 500_000,
      isActive: true,
      stock: { expectedOnHand: expected, onHand },
    });
  };

  it('R2: does not overwrite stock that changed since the seller looked', async () => {
    const seller = await openShop();
    const product = await publish(seller);
    const skuId = product.skus[0]!.id;
    await db.stock.update({ where: { skuId }, data: { onHand: 7 } });

    const { body } = await setStock(seller, product, 10, 20).expect(409);
    expect(body.error).toMatchObject({ code: 'STOCK_CHANGED', details: { onHand: 7 } });
    expect(await db.stock.findUnique({ where: { skuId } })).toMatchObject({ onHand: 7 });
    // The price in the same request must roll back too.
    expect((await db.sku.findUniqueOrThrow({ where: { id: skuId } })).priceAmount).toBe(459_000n);
    await setStock(seller, product, 7, 20).expect(200);
  });

  it('R2: lets one of ten concurrent stock changes win', async () => {
    const seller = await openShop();
    const product = await publish(seller);
    const skuId = product.skus[0]!.id;
    const inventory = app.get(InventoryService);
    const results = await Promise.allSettled(
      Array.from({ length: 10 }, (_, i) =>
        db.$transaction((tx) => inventory.setOnHand(tx, skuId, 10, 100 + i)),
      ),
    );
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
  });

  it('R2: cannot go below what buyers have reserved', async () => {
    const seller = await openShop();
    const product = await publish(seller);
    const skuId = product.skus[0]!.id;
    await db.stock.update({ where: { skuId }, data: { reserved: 4 } });

    const { body } = await setStock(seller, product, 10, 3).expect(409);
    expect(body.error.code).toBe('STOCK_RESERVED');
    await expect(db.stock.update({ where: { skuId }, data: { onHand: 3 } })).rejects.toThrow();
    const detail = await guest.get(`/v1/products/${product.id}`).expect(200);
    expect(detail.body.skus[0].available).toBe(6);
  });
});

describe('browsing', () => {
  const search = async (query: string) =>
    (await guest.get(`/v1/products?${query}`).expect(200)).body as {
      items: ProductCard[];
      nextCursor: string | null;
    };

  it('finds products with or without Vietnamese diacritics', async () => {
    const seller = await openShop();
    const token = `ma${randomUUID().slice(0, 8)}`;
    const product = await publish(seller, { name: `Cà phê Đắk Lắk ${token}` });
    for (const words of ['cà phê đắk', 'ca phe dak', 'DAK phe']) {
      const { items } = await search(`q=${encodeURIComponent(`${words} ${token}`)}`);
      expect(items.map((item) => item.id)).toEqual([product.id]);
    }
    expect((await search('q=%25')).items).toEqual([]);
  });

  it('pages by price without gaps or repeats, even when prices are equal', async () => {
    const seller = await openShop();
    const { slug, id: categoryId } = await db.category.create({
      data: { name: 'Riêng', slug: randomUUID(), position: 0, parentId: parent.id },
    });
    const prices = [30_000, 10_000, 20_000, 20_000, 20_000];
    for (const price of prices) await publish(seller, { categoryId, ...single(price) });

    for (const sort of ['price_asc', 'price_desc', 'newest']) {
      const seen: ProductCard[] = [];
      let cursor: string | null = null;
      do {
        const page = await search(
          `category=${slug}&sort=${sort}&limit=2${cursor ? `&cursor=${cursor}` : ''}`,
        );
        seen.push(...page.items);
        cursor = page.nextCursor;
      } while (cursor);
      expect(new Set(seen.map((item) => item.id)).size).toBe(5);
      const amounts = seen.map((item) => item.minPriceAmount);
      if (sort === 'price_asc') expect(amounts).toEqual([...prices].sort((a, b) => a - b));
      if (sort === 'price_desc') expect(amounts).toEqual([...prices].sort((a, b) => b - a));
    }
    const { items } = await search(`category=${slug}&minPrice=15000&maxPrice=25000`);
    expect(items).toHaveLength(3);
  });

  it('includes sub-categories when browsing a parent', async () => {
    const product = await publish(await openShop());
    const { items } = await search(`category=${parent.slug}&limit=50`);
    expect(items.map((item) => item.id)).toContain(product.id);
    const detail = await guest.get(`/v1/products/${product.id}`).expect(200);
    expect(detail.body.categories).toEqual([
      { name: 'Điện tử', slug: parent.slug },
      { name: 'Tai nghe', slug: leaf.slug },
    ]);
  });

  it('marks sold-out products and refuses a broken cursor', async () => {
    const product = await publish(await openShop(), single(50_000, 0));
    const { items } = await search('limit=50');
    expect(items.find((item) => item.id === product.id)).toMatchObject({ soldOut: true });
    await guest.get('/v1/products?cursor=abc').expect(400);
  });
});
