import type { Page, ProductCard, ProductDetail, SearchProductsQuery } from '@choviet/contracts';
import type { Prisma } from '@choviet/db';
import { Injectable } from '@nestjs/common';
import { InventoryService } from '../inventory/index.js';
import { Database, notFound, toPlainWords } from '../platform/index.js';
import { ShopService } from '../shop/index.js';
import { CategoryService } from './category.service.js';
import { decodeCursor, encodeCursor } from './cursor.js';
import { ImageService } from './image.service.js';

const activeSkus = { skus: { where: { isActive: true }, orderBy: { id: 'asc' } } } as const;

@Injectable()
export class StorefrontService {
  constructor(
    private readonly db: Database,
    private readonly categories: CategoryService,
    private readonly inventory: InventoryService,
    private readonly shops: ShopService,
    private readonly images: ImageService,
  ) {}

  async search(query: SearchProductsQuery): Promise<Page<ProductCard>> {
    const { q, category, minPrice, maxPrice, sort, cursor, limit } = query;
    const words = q ? toPlainWords(q).split(' ').filter(Boolean) : [];
    if (q && words.length === 0) return { items: [], nextCursor: null };

    const filters: Prisma.ProductWhereInput[] = words.map((word) => ({
      searchText: { contains: word },
    }));
    if (category) filters.push({ categoryId: { in: await this.categories.idsUnder(category) } });
    if (minPrice !== undefined) filters.push({ minPriceAmount: { gte: BigInt(minPrice) } });
    if (maxPrice !== undefined) filters.push({ minPriceAmount: { lte: BigInt(maxPrice) } });
    if (cursor) filters.push(after(sort, decodeCursor(cursor, sort)));

    const direction = sort === 'price_asc' ? 'asc' : 'desc';
    const rows = await this.db.client.product.findMany({
      where: { status: 'active', AND: filters },
      include: activeSkus,
      orderBy:
        sort === 'newest' ? { id: 'desc' } : [{ minPriceAmount: direction }, { id: direction }],
      take: limit + 1,
    });
    const page = rows.slice(0, limit);
    const [levels, shops] = await Promise.all([
      this.inventory.levels(page.flatMap((row) => row.skus.map((sku) => sku.id))),
      this.shops.findActive(page.map((row) => row.shopId)),
    ]);
    const last = page.at(-1);
    return {
      items: page
        .filter((row) => shops.has(row.shopId))
        .map((row) => ({
          id: row.id,
          name: row.name,
          image: this.images.describe(row.images[0]!),
          minPriceAmount: Number(row.minPriceAmount),
          soldOut: row.skus.every((sku) => (levels.get(sku.id)?.available ?? 0) === 0),
        })),
      nextCursor: rows.length > limit && last ? encodeCursor(sort, last) : null,
    };
  }

  async detail(id: string): Promise<ProductDetail> {
    const row = await this.db.client.product.findFirst({
      where: { id, status: 'active' },
      include: activeSkus,
    });
    if (!row) throw notFound();
    const [shops, categories, levels] = await Promise.all([
      this.shops.findActive([row.shopId]),
      this.categories.path(row.categoryId),
      this.inventory.levels(row.skus.map((sku) => sku.id)),
    ]);
    const shop = shops.get(row.shopId);
    if (!shop) throw notFound();
    return {
      id: row.id,
      name: row.name,
      description: row.description,
      images: row.images.map((key) => this.images.describe(key)),
      categories,
      shop,
      optionNames: row.optionNames,
      skus: row.skus.map((sku) => ({
        id: sku.id,
        optionValues: sku.optionValues,
        priceAmount: Number(sku.priceAmount),
        available: levels.get(sku.id)?.available ?? 0,
      })),
    };
  }
}

function after(
  sort: SearchProductsQuery['sort'],
  { id, price }: { id: string; price: bigint },
): Prisma.ProductWhereInput {
  if (sort === 'newest') return { id: { lt: id } };
  const beyond = sort === 'price_asc' ? 'gt' : 'lt';
  return {
    OR: [{ minPriceAmount: { [beyond]: price } }, { minPriceAmount: price, id: { [beyond]: id } }],
  };
}
