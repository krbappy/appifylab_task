import rateLimit from 'express-rate-limit';
import type { Request, Response, NextFunction } from 'express';
import ApiError from '../utils/ApiError';

const handler = (_req: Request, _res: Response, next: NextFunction) =>
  next(new ApiError('rate_limited', 'Too many requests, please slow down and try again later.'));

const common = { standardHeaders: true, legacyHeaders: false, handler } as const;

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  ...common,
});

export const writeLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 60,
  keyGenerator: (req: Request) => req.user?.id ?? req.ip ?? 'unknown',
  ...common,
});

export const globalLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 600,
  ...common,
});
