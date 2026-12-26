import type { Page, ReviewProduct, ReviewQueueQuery } from '@choviet/contracts';
import { Injectable } from '@nestjs/common';
import { InventoryService } from '../inventory/index.js';
import { AppError, AuditLog, Database, notFound } from '../platform/index.js';
import { ShopService } from '../shop/index.js';
import { ImageService } from './image.service.js';
import { toSellerProduct, withSkus } from './product-view.js';

export interface Reviewer {
  id: string;
  ip?: string;
}

@Injectable()
export class ReviewService {
  constructor(
    private readonly db: Database,
    private readonly audit: AuditLog,
    private readonly inventory: InventoryService,
    private readonly shops: ShopService,
    private readonly images: ImageService,
  ) {}

  async queue({ cursor, limit }: ReviewQueueQuery): Promise<Page<ReviewProduct>> {
    const rows = await this.db.client.product.findMany({
      where: { status: 'pending', ...(cursor && { id: { gt: cursor } }) },
      include: { ...withSkus, category: true },
      orderBy: { id: 'asc' },
      take: limit + 1,
    });
    const page = rows.slice(0, limit);
    const [levels, shops] = await Promise.all([
      this.inventory.levels(page.flatMap((row) => row.skus.map((sku) => sku.id))),
      this.shops.findActive(page.map((row) => row.shopId)),
    ]);
    const items = page.map((row) => ({
      ...toSellerProduct(row, levels, this.images),
      version: row.version,
      shopName: shops.get(row.shopId)?.name ?? 'Shop không còn hoạt động',
      categoryName: row.category.name,
    }));
    return { items, nextCursor: rows.length > limit ? (items.at(-1)?.id ?? null) : null };
  }

  approve(id: string, version: number, reviewer: Reviewer): Promise<void> {
    return this.decide(id, version, reviewer, 'active', null);
  }

  reject(id: string, version: number, reviewer: Reviewer, reason: string): Promise<void> {
    return this.decide(id, version, reviewer, 'rejected', reason);
  }

  // The version pins the decision to the content the reviewer actually read.
  private decide(
    id: string,
    version: number,
    reviewer: Reviewer,
    status: 'active' | 'rejected',
    reviewNote: string | null,
  ): Promise<void> {
    return this.db.client.$transaction(async (tx) => {
      const changed = await tx.product.updateMany({
        where: { id, version, status: 'pending' },
        data: { status, reviewNote },
      });
      if (changed.count === 0) {
        if (!(await tx.product.findUnique({ where: { id }, select: { id: true } })))
          throw notFound();
        throw new AppError(
          409,
          'PRODUCT_CHANGED',
          'Sản phẩm vừa được sửa hoặc đã xử lý, hãy tải lại',
        );
      }
      await this.audit.record(tx, {
        actorId: reviewer.id,
        action: status === 'active' ? 'product.approve' : 'product.reject',
        target: `product:${id}`,
        ip: reviewer.ip,
        metadata: { version, ...(reviewNote && { reason: reviewNote }) },
      });
    });
  }
}
