import { randomBytes } from 'node:crypto';
import type {
  ListShopsQuery,
  MyShop,
  OpenShopInput,
  Page,
  Shop,
  ShopRole,
  ShopStatus,
} from '@choviet/contracts';
import { Injectable } from '@nestjs/common';
import { AppError, AuditLog, Database, isUniqueViolation, notFound } from '../platform/index.js';
import { slugify } from './slug.js';

export interface Reviewer {
  id: string;
  ip?: string;
}

export type ShopSummary = Pick<Shop, 'id' | 'name' | 'slug'>;

interface ShopRow {
  id: string;
  name: string;
  slug: string;
  status: string;
  reviewNote: string | null;
  createdAt: Date;
}

function toShop(row: ShopRow): Shop {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    status: row.status as ShopStatus,
    reviewNote: row.reviewNote,
    createdAt: row.createdAt.toISOString(),
  };
}

@Injectable()
export class ShopService {
  constructor(
    private readonly db: Database,
    private readonly audit: AuditLog,
  ) {}

  async open(ownerId: string, input: OpenShopInput): Promise<MyShop> {
    const base = slugify(input.name) || 'shop';
    try {
      return await this.create(ownerId, input.name, base);
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
      return this.create(ownerId, input.name, `${base}-${randomBytes(4).toString('hex')}`);
    }
  }

  async listMine(userId: string): Promise<MyShop[]> {
    const rows = await this.db.client.shopMember.findMany({
      where: { userId },
      include: { shop: true },
      orderBy: { createdAt: 'asc' },
    });
    return rows.map((row) => ({ ...toShop(row.shop), role: row.role as ShopRole }));
  }

  async getMine(userId: string, shopId: string): Promise<MyShop> {
    const row = await this.db.client.shopMember.findUnique({
      where: { shopId_userId: { shopId, userId } },
      include: { shop: true },
    });
    if (!row) throw notFound();
    return { ...toShop(row.shop), role: row.role as ShopRole };
  }

  async requireOwner(userId: string, shopId: string): Promise<MyShop> {
    const shop = await this.getMine(userId, shopId);
    if (shop.role !== 'owner') throw notFound();
    return shop;
  }

  async requireActiveOwner(userId: string, shopId: string): Promise<void> {
    const shop = await this.requireOwner(userId, shopId);
    if (shop.status !== 'active') {
      throw new AppError(409, 'SHOP_NOT_ACTIVE', 'Shop cần được duyệt trước khi đăng bán');
    }
  }

  async findActive(ids: string[]): Promise<Map<string, ShopSummary>> {
    const rows = await this.db.client.shop.findMany({
      where: { id: { in: ids }, status: 'active' },
      select: { id: true, name: true, slug: true },
    });
    return new Map(rows.map((row) => [row.id, row]));
  }

  async listForReview({ status, cursor, limit }: ListShopsQuery): Promise<Page<Shop>> {
    const rows = await this.db.client.shop.findMany({
      where: { status, ...(cursor && { id: { gt: cursor } }) },
      orderBy: { id: 'asc' },
      take: limit + 1,
    });
    const items = rows.slice(0, limit).map(toShop);
    return { items, nextCursor: rows.length > limit ? (items.at(-1)?.id ?? null) : null };
  }

  approve(shopId: string, reviewer: Reviewer): Promise<Shop> {
    return this.review(shopId, reviewer, 'active', null);
  }

  reject(shopId: string, reviewer: Reviewer, reason: string): Promise<Shop> {
    return this.review(shopId, reviewer, 'rejected', reason);
  }

  private async create(ownerId: string, name: string, slug: string): Promise<MyShop> {
    const shop = await this.db.client.shop.create({
      data: { name, slug, members: { create: { userId: ownerId, role: 'owner' } } },
    });
    return { ...toShop(shop), role: 'owner' };
  }

  private review(
    shopId: string,
    reviewer: Reviewer,
    status: 'active' | 'rejected',
    reviewNote: string | null,
  ): Promise<Shop> {
    return this.db.client.$transaction(async (tx) => {
      const changed = await tx.shop.updateMany({
        where: { id: shopId, status: 'pending' },
        data: { status, reviewNote },
      });
      const shop = await tx.shop.findUnique({ where: { id: shopId } });
      if (!shop) throw notFound();
      if (changed.count === 0) {
        throw new AppError(409, 'SHOP_NOT_PENDING', 'Shop này đã được xử lý trước đó');
      }
      await this.audit.record(tx, {
        actorId: reviewer.id,
        action: status === 'active' ? 'shop.approve' : 'shop.reject',
        target: `shop:${shopId}`,
        ip: reviewer.ip,
        metadata: reviewNote ? { reason: reviewNote } : {},
      });
      return toShop(shop);
    });
  }
}
