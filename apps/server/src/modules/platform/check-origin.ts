import type { ErrorResponse } from '@choviet/contracts';
import type { RequestHandler } from 'express';

const safeMethods = new Set(['GET', 'HEAD', 'OPTIONS']);

// Browsers always send Origin on cross-site writes. Requests without it come from servers or apps.
export function checkOrigin(allowed: string[]): RequestHandler {
  return (req, res, next) => {
    const origin = req.headers.origin;
    if (safeMethods.has(req.method) || !origin || allowed.includes(origin)) return next();
    const body: ErrorResponse = {
      error: { code: 'ORIGIN_NOT_ALLOWED', message: 'Yêu cầu đến từ trang không được phép' },
    };
    res.status(403).json(body);
  };
}
