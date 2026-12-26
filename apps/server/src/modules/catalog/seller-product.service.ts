import type {
  CreateProductInput,
  ListShopProductsQuery,
  NewSkuInput,
  Page,
  ProductContentInput,
  ProductImage,
  SellerProduct,
  UpdateSkuInput,
} from '@choviet/contracts';
import { MAX_VARIANTS } from '@choviet/contracts';
import { Injectable } from '@nestjs/common';
import { InventoryService } from '../inventory/index.js';
import {
  AppError,
  Database,
  type Tx,
  isUniqueViolation,
  notFound,
  toPlainWords,
} from '../platform/index.js';
import { ShopService } from '../shop/index.js';
import { CategoryService } from './category.service.js';
import { ImageService } from './image.service.js';
import { type ProductRow, toSellerProduct, withSkus } from './product-view.js';

const variantExists = () => new AppError(409, 'VARIANT_EXISTS', 'Phân loại này đã có');

const contentData = ({ name, categoryId, description, imageKeys }: ProductContentInput) => ({
  name,
  searchText: toPlainWords(name),
  categoryId,
  description,
  images: imageKeys,
});

const lowestPrice = (prices: number[]) => BigInt(Math.min(...prices));

@Injectable()
export class SellerProductService {
  constructor(
    private readonly db: Database,
    private readonly shops: ShopService,
    private readonly categories: CategoryService,
    private readonly inventory: InventoryService,
    private readonly images: ImageService,
  ) {}

  async uploadImage(userId: string, shopId: string, file: Buffer): Promise<ProductImage> {
    await this.shops.requireOwner(userId, shopId);
    return this.images.upload(shopId, file);
  }

  async create(userId: string, shopId: string, input: CreateProductInput): Promise<SellerProduct> {
    await this.shops.requireActiveOwner(userId, shopId);
    await this.checkContent(shopId, input);
    const id = await this.db.client.$transaction(async (tx) => {
      const product = await tx.product.create({
        data: {
          ...contentData(input),
          shopId,
          optionNames: input.optionNames,
          minPriceAmount: lowestPrice(input.skus.map((sku) => sku.priceAmount)),
        },
      });
      for (const sku of input.skus) await this.createSku(tx, product.id, sku);
      return product.id;
    });
    return this.get(userId, shopId, id);
  }

  async list(
    userId: string,
    shopId: string,
    { status, cursor, limit }: ListShopProductsQuery,
  ): Promise<Page<SellerProduct>> {
    await this.shops.requireOwner(userId, shopId);
    const rows = await this.db.client.product.findMany({
      where: { shopId, status, ...(cursor && { id: { lt: cursor } }) },
      include: withSkus,
      orderBy: { id: 'desc' },
      take: limit + 1,
    });
    const items = await this.view(rows.slice(0, limit));
    return { items, nextCursor: rows.length > limit ? (items.at(-1)?.id ?? null) : null };
  }

  async get(userId: string, shopId: string, id: string): Promise<SellerProduct> {
    await this.shops.requireOwner(userId, shopId);
    const row = await this.db.client.product.findFirst({
      where: { id, shopId },
      include: withSkus,
    });
    if (!row) throw notFound();
    const [product] = await this.view([row]);
    return product!;
  }

  // Buyers only ever see content a moderator approved, so any edit goes back to review.
  async updateContent(
    userId: string,
    shopId: string,
    id: string,
    input: ProductContentInput,
  ): Promise<SellerProduct> {
    await this.shops.requireActiveOwner(userId, shopId);
    await this.checkContent(shopId, input);
    const changed = await this.db.client.product.updateMany({
      where: { id, shopId },
      data: { ...contentData(input), ...backToReview },
    });
    if (changed.count === 0) throw notFound();
    return this.get(userId, shopId, id);
  }

  async setVisible(
    userId: string,
    shopId: string,
    id: string,
    visible: boolean,
  ): Promise<SellerProduct> {
    await this.shops.requireOwner(userId, shopId);
    const [from, to] = visible ? ['hidden', 'active'] : ['active', 'hidden'];
    const changed = await this.db.client.product.updateMany({
      where: { id, shopId, status: from },
      data: { status: to },
    });
    const product = await this.get(userId, shopId, id);
    if (changed.count === 0) {
      throw new AppError(
        409,
        'PRODUCT_STATUS_INVALID',
        'Trạng thái sản phẩm vừa thay đổi, hãy tải lại',
      );
    }
    return product;
  }

  async addSku(
    userId: string,
    shopId: string,
    id: string,
    input: NewSkuInput,
  ): Promise<SellerProduct> {
    await this.shops.requireActiveOwner(userId, shopId);
    await this.db.client.$transaction(async (tx) => {
      const product = await this.lock(tx, shopId, id);
      if (
        product.optionNames.length === 0 ||
        input.optionValues.length !== product.optionNames.length
      ) {
        throw new AppError(400, 'VALIDATION_FAILED', 'Thông tin chưa hợp lệ', {
          fields: { optionValues: 'Phân loại không khớp với sản phẩm' },
        });
      }
      const same = (values: string[]) => JSON.stringify(values).toLocaleLowerCase('vi');
      if (product.skus.some((sku) => same(sku.optionValues) === same(input.optionValues))) {
        throw variantExists();
      }
      if (product.skus.length >= MAX_VARIANTS) {
        throw new AppError(400, 'VALIDATION_FAILED', `Tối đa ${MAX_VARIANTS} phân loại`);
      }
      await this.createSku(tx, id, input);
      await tx.product.update({ where: { id }, data: backToReview });
      await this.refreshMinPrice(tx, id);
    });
    return this.get(userId, shopId, id);
  }

  async updateSku(
    userId: string,
    shopId: string,
    id: string,
    skuId: string,
    { priceAmount, isActive, stock }: UpdateSkuInput,
  ): Promise<SellerProduct> {
    await this.shops.requireOwner(userId, shopId);
    await this.db.client.$transaction(async (tx) => {
      const product = await this.lock(tx, shopId, id);
      if (!product.skus.some((sku) => sku.id === skuId)) throw notFound();
      if (!isActive && !product.skus.some((sku) => sku.isActive && sku.id !== skuId)) {
        throw new AppError(
          409,
          'LAST_VARIANT',
          'Cần giữ ít nhất một phân loại, hãy ẩn cả sản phẩm',
        );
      }
      await tx.sku.update({
        where: { id: skuId },
        data: { priceAmount: BigInt(priceAmount), isActive },
      });
      if (stock) await this.inventory.setOnHand(tx, skuId, stock.expectedOnHand, stock.onHand);
      await this.refreshMinPrice(tx, id);
    });
    return this.get(userId, shopId, id);
  }

  private async checkContent(shopId: string, input: ProductContentInput): Promise<void> {
    await Promise.all([
      this.categories.requireLeaf(input.categoryId),
      this.images.requireOwned(shopId, input.imageKeys),
    ]);
  }

  private async createSku(tx: Tx, productId: string, sku: NewSkuInput): Promise<void> {
    try {
      const { id } = await tx.sku.create({
        data: { productId, optionValues: sku.optionValues, priceAmount: BigInt(sku.priceAmount) },
      });
      await this.inventory.create(tx, [{ skuId: id, onHand: sku.onHand }]);
    } catch (error) {
      if (isUniqueViolation(error)) throw variantExists();
      throw error;
    }
  }

  // Variant changes take turns per product, so the lowest price and "at least one active" stay true.
  private async lock(tx: Tx, shopId: string, id: string): Promise<ProductRow> {
    await tx.$queryRaw`SELECT 1 FROM products WHERE id = ${id}::uuid FOR UPDATE`;
    const product = await tx.product.findFirst({ where: { id, shopId }, include: withSkus });
    if (!product) throw notFound();
    return product;
  }

  private async refreshMinPrice(tx: Tx, id: string): Promise<void> {
    await tx.$executeRaw`
      UPDATE products SET min_price_amount =
        (SELECT min(price_amount) FROM skus WHERE product_id = ${id}::uuid AND is_active)
      WHERE id = ${id}::uuid`;
  }

  private async view(rows: ProductRow[]): Promise<SellerProduct[]> {
    const levels = await this.inventory.levels(
      rows.flatMap((row) => row.skus.map((sku) => sku.id)),
    );
    return rows.map((row) => toSellerProduct(row, levels, this.images));
  }
}

const backToReview = { status: 'pending', reviewNote: null, version: { increment: 1 } };
