import type { ProductStatus, SellerProduct } from '@choviet/contracts';
import type { Prisma } from '@choviet/db';
import type { StockLevel } from '../inventory/index.js';
import type { ImageService } from './image.service.js';

export const withSkus = { skus: { orderBy: { id: 'asc' } } } satisfies Prisma.ProductInclude;
export type ProductRow = Prisma.ProductGetPayload<{ include: typeof withSkus }>;

export function toSellerProduct(
  row: ProductRow,
  levels: Map<string, StockLevel>,
  images: ImageService,
): SellerProduct {
  return {
    id: row.id,
    name: row.name,
    categoryId: row.categoryId,
    description: row.description,
    images: row.images.map((key) => images.describe(key)),
    optionNames: row.optionNames,
    status: row.status as ProductStatus,
    reviewNote: row.reviewNote,
    skus: row.skus.map((sku) => ({
      id: sku.id,
      optionValues: sku.optionValues,
      priceAmount: Number(sku.priceAmount),
      isActive: sku.isActive,
      onHand: levels.get(sku.id)?.onHand ?? 0,
      reserved: levels.get(sku.id)?.reserved ?? 0,
    })),
  };
}
