import { z } from 'zod';

export const shopStatuses = ['pending', 'active', 'rejected', 'locked'] as const;
export type ShopStatus = (typeof shopStatuses)[number];

export const shopRoles = ['owner', 'staff'] as const;
export type ShopRole = (typeof shopRoles)[number];

export const openShopSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, 'Tên Shop cần ít nhất 3 ký tự')
    .max(60, 'Tên Shop tối đa 60 ký tự')
    .regex(/[\p{L}\p{N}]/u, 'Tên Shop cần có chữ hoặc số'),
});
export type OpenShopInput = z.infer<typeof openShopSchema>;

export const rejectShopSchema = z.object({
  reason: z.string().trim().min(5, 'Vui lòng ghi rõ lý do').max(500, 'Lý do tối đa 500 ký tự'),
});
export type RejectShopInput = z.infer<typeof rejectShopSchema>;

export const listShopsSchema = z.object({
  status: z.enum(shopStatuses).default('pending'),
  cursor: z.uuid().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});
export type ListShopsQuery = z.infer<typeof listShopsSchema>;

export interface Shop {
  id: string;
  name: string;
  slug: string;
  status: ShopStatus;
  reviewNote: string | null;
  createdAt: string;
}

export interface MyShop extends Shop {
  role: ShopRole;
}

export interface Page<T> {
  items: T[];
  nextCursor: string | null;
}
