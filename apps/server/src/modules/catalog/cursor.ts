import type { ProductSort } from '@choviet/contracts';
import { z } from 'zod';
import { AppError } from '../platform/index.js';

const cursorSchema = z.object({
  sort: z.string(),
  id: z.uuid(),
  price: z.string().regex(/^\d{1,12}$/),
});

export function encodeCursor(
  sort: ProductSort,
  row: { id: string; minPriceAmount: bigint },
): string {
  const value = { sort, id: row.id, price: String(row.minPriceAmount) };
  return Buffer.from(JSON.stringify(value)).toString('base64url');
}

export function decodeCursor(cursor: string, sort: ProductSort): { id: string; price: bigint } {
  try {
    const value = cursorSchema.parse(JSON.parse(Buffer.from(cursor, 'base64url').toString()));
    if (value.sort === sort) return { id: value.id, price: BigInt(value.price) };
  } catch {
    // Falls through to the same answer as a cursor from another sort order.
  }
  throw new AppError(400, 'VALIDATION_FAILED', 'Trang này không còn hợp lệ, hãy tìm lại từ đầu');
}
