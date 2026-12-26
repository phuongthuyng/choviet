import { Injectable } from '@nestjs/common';
import { AppError, Database, type Tx, notFound } from '../platform/index.js';

export interface StockLevel {
  onHand: number;
  reserved: number;
  available: number;
}

@Injectable()
export class InventoryService {
  constructor(private readonly db: Database) {}

  async create(tx: Tx, rows: { skuId: string; onHand: number }[]): Promise<void> {
    await tx.stock.createMany({ data: rows });
  }

  // Compare and set: a plain "set to 10" could bring back units sold since the seller opened the page.
  async setOnHand(tx: Tx, skuId: string, expectedOnHand: number, onHand: number): Promise<void> {
    const changed = await tx.$executeRaw`
      UPDATE stock SET on_hand = ${onHand}
      WHERE sku_id = ${skuId}::uuid AND on_hand = ${expectedOnHand} AND reserved <= ${onHand}`;
    if (changed === 1) return;

    const current = await tx.stock.findUnique({ where: { skuId } });
    if (!current) throw notFound();
    const { onHand: actual, reserved } = current;
    if (actual !== expectedOnHand) {
      throw new AppError(
        409,
        'STOCK_CHANGED',
        `Tồn kho vừa đổi thành ${actual}, hãy kiểm tra lại`,
        {
          onHand: actual,
        },
      );
    }
    throw new AppError(409, 'STOCK_RESERVED', `Đang có ${reserved} sản phẩm giữ cho khách`, {
      reserved,
    });
  }

  async levels(skuIds: string[]): Promise<Map<string, StockLevel>> {
    const rows = await this.db.client.stock.findMany({ where: { skuId: { in: skuIds } } });
    return new Map(
      rows.map(({ skuId, onHand, reserved }) => [
        skuId,
        { onHand, reserved, available: onHand - reserved },
      ]),
    );
  }
}
