import { z } from 'zod';

export const productStatuses = ['pending', 'active', 'rejected', 'hidden'] as const;
export type ProductStatus = (typeof productStatuses)[number];

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_PRODUCT_IMAGES = 9;
export const MAX_OPTIONS = 2;
export const MAX_VARIANTS = 50;

const priceAmount = z
  .int('Giá phải là số nguyên')
  .min(1_000, 'Giá thấp nhất là 1.000 ₫')
  .max(1_000_000_000, 'Giá cao nhất là 1 tỷ đồng');
const quantity = z
  .int('Số lượng phải là số nguyên')
  .min(0, 'Số lượng không được âm')
  .max(1_000_000, 'Số lượng tối đa 1.000.000');
const optionText = z
  .string()
  .trim()
  .min(1, 'Vui lòng nhập phân loại')
  .max(30, 'Phân loại tối đa 30 ký tự');

export const productContentSchema = z.object({
  name: z
    .string()
    .trim()
    .min(10, 'Tên sản phẩm cần ít nhất 10 ký tự')
    .max(120, 'Tên sản phẩm tối đa 120 ký tự'),
  categoryId: z.uuid('Vui lòng chọn ngành hàng'),
  description: z
    .string()
    .trim()
    .min(20, 'Mô tả cần ít nhất 20 ký tự')
    .max(5_000, 'Mô tả tối đa 5.000 ký tự'),
  imageKeys: z
    .array(z.string().max(100))
    .min(1, 'Cần ít nhất 1 ảnh')
    .max(MAX_PRODUCT_IMAGES, `Tối đa ${MAX_PRODUCT_IMAGES} ảnh`),
});
export type ProductContentInput = z.infer<typeof productContentSchema>;

export const newSkuSchema = z.object({
  optionValues: z.array(optionText).max(MAX_OPTIONS),
  priceAmount,
  onHand: quantity,
});
export type NewSkuInput = z.infer<typeof newSkuSchema>;

const sameText = (a: string) => a.toLocaleLowerCase('vi');

export const createProductSchema = productContentSchema
  .extend({
    optionNames: z.array(optionText).max(MAX_OPTIONS, `Tối đa ${MAX_OPTIONS} nhóm phân loại`),
    skus: z.array(newSkuSchema).min(1).max(MAX_VARIANTS, `Tối đa ${MAX_VARIANTS} phân loại`),
  })
  .superRefine(({ optionNames, skus }, context) => {
    const issue = (path: (string | number)[], message: string) =>
      context.addIssue({ code: 'custom', path, message });

    if (new Set(optionNames.map(sameText)).size !== optionNames.length) {
      issue(['optionNames'], 'Hai nhóm phân loại phải khác tên');
    }
    if (optionNames.length === 0 && skus.length > 1) {
      issue(['skus'], 'Cần đặt tên nhóm phân loại');
    }
    const seen = new Set<string>();
    skus.forEach((sku, index) => {
      if (sku.optionValues.length !== optionNames.length) {
        issue(['skus', index, 'optionValues'], 'Thiếu giá trị phân loại');
      }
      const key = JSON.stringify(sku.optionValues.map(sameText));
      if (seen.has(key)) issue(['skus', index, 'optionValues'], 'Phân loại bị trùng');
      seen.add(key);
    });
  });
export type CreateProductInput = z.infer<typeof createProductSchema>;

export const updateSkuSchema = z.object({
  priceAmount,
  isActive: z.boolean(),
  // The stock the seller saw, so a sale that happened meanwhile is not overwritten.
  stock: z.object({ expectedOnHand: quantity, onHand: quantity }).optional(),
});
export type UpdateSkuInput = z.infer<typeof updateSkuSchema>;

const version = z.int().min(1);
export const approveProductSchema = z.object({ version });
export type ApproveProductInput = z.infer<typeof approveProductSchema>;
export const rejectProductSchema = z.object({
  version,
  reason: z.string().trim().min(5, 'Vui lòng ghi rõ lý do').max(500, 'Lý do tối đa 500 ký tự'),
});
export type RejectProductInput = z.infer<typeof rejectProductSchema>;

const limit = z.coerce.number().int().min(1).max(50).default(20);

export const listShopProductsSchema = z.object({
  status: z.enum(productStatuses).optional(),
  cursor: z.uuid().optional(),
  limit,
});
export type ListShopProductsQuery = z.infer<typeof listShopProductsSchema>;

export const reviewQueueSchema = z.object({ cursor: z.uuid().optional(), limit });
export type ReviewQueueQuery = z.infer<typeof reviewQueueSchema>;

export const productSorts = ['newest', 'price_asc', 'price_desc'] as const;
export type ProductSort = (typeof productSorts)[number];

const priceFilter = z.coerce.number().int().min(0).max(1_000_000_000).optional();
export const searchProductsSchema = z.object({
  q: z.string().trim().max(100).optional(),
  category: z.string().max(100).optional(),
  minPrice: priceFilter,
  maxPrice: priceFilter,
  sort: z.enum(productSorts).default('newest'),
  cursor: z.string().max(200).optional(),
  limit,
});
export type SearchProductsQuery = z.infer<typeof searchProductsSchema>;

export interface Category {
  id: string;
  name: string;
  slug: string;
  children: Category[];
}

export interface ProductImage {
  key: string;
  url: string;
  thumbnailUrl: string;
}

export interface ProductCard {
  id: string;
  name: string;
  image: ProductImage;
  minPriceAmount: number;
  soldOut: boolean;
}

export interface CategoryRef {
  name: string;
  slug: string;
}

export interface ProductDetail {
  id: string;
  name: string;
  description: string;
  images: ProductImage[];
  categories: CategoryRef[];
  shop: { id: string; name: string; slug: string };
  optionNames: string[];
  skus: { id: string; optionValues: string[]; priceAmount: number; available: number }[];
}

export interface SellerSku {
  id: string;
  optionValues: string[];
  priceAmount: number;
  isActive: boolean;
  onHand: number;
  reserved: number;
}

export interface SellerProduct {
  id: string;
  name: string;
  categoryId: string;
  description: string;
  images: ProductImage[];
  optionNames: string[];
  status: ProductStatus;
  reviewNote: string | null;
  skus: SellerSku[];
}

export interface ReviewProduct extends SellerProduct {
  version: number;
  shopName: string;
  categoryName: string;
}
