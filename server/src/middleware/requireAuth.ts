import type { Request, Response, NextFunction } from 'express';
import { COOKIES } from '../constants';
import ApiError from '../utils/ApiError';
import { verifyAccessToken } from '../utils/tokens';

export default function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const token = req.cookies?.[COOKIES.ACCESS] as string | undefined;
  if (!token) return next(ApiError.unauthorized());
  try {
    const payload = verifyAccessToken(token);
    req.user = { id: payload.sub };
    return next();
  } catch {
    return next(ApiError.unauthorized('Session expired'));
  }
}
