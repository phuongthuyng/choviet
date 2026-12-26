export const errorCodes = [
  'VALIDATION_FAILED',
  'UNAUTHENTICATED',
  'INVALID_CREDENTIALS',
  'INVALID_CSRF_TOKEN',
  'ORIGIN_NOT_ALLOWED',
  'NOT_FOUND',
  'EMAIL_TAKEN',
  'SHOP_NOT_PENDING',
  'BAD_REQUEST',
  'INTERNAL',
] as const;

export type ErrorCode = (typeof errorCodes)[number];

export interface ErrorResponse {
  error: { code: ErrorCode; message: string; details?: Record<string, unknown> };
}
