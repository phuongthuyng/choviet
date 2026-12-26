export const errorCodes = [
  'VALIDATION_FAILED',
  'UNAUTHENTICATED',
  'INVALID_CREDENTIALS',
  'INVALID_CSRF_TOKEN',
  'ORIGIN_NOT_ALLOWED',
  'NOT_FOUND',
  'EMAIL_TAKEN',
  'SHOP_NOT_PENDING',
  'SHOP_NOT_ACTIVE',
  'PRODUCT_CHANGED',
  'PRODUCT_STATUS_INVALID',
  'VARIANT_EXISTS',
  'LAST_VARIANT',
  'STOCK_CHANGED',
  'STOCK_RESERVED',
  'IMAGE_INVALID',
  'FILE_TOO_LARGE',
  'BAD_REQUEST',
  'INTERNAL',
] as const;

export type ErrorCode = (typeof errorCodes)[number];

export interface ErrorResponse {
  error: { code: ErrorCode; message: string; details?: Record<string, unknown> };
}
