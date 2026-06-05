import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import { COOKIES, CSRF_HEADER } from '../constants';
import ApiError from '../utils/ApiError';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function timingSafeEqualStr(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) return false;
  return crypto.timingSafeEqual(ab, bb);
}

export default function csrfProtection(req: Request, _res: Response, next: NextFunction): void {
  if (SAFE_METHODS.has(req.method)) return next();
  const cookie = req.cookies?.[COOKIES.CSRF] as string | undefined;
  const header = req.get(CSRF_HEADER);
  if (!cookie || !header || !timingSafeEqualStr(cookie, header)) {
    return next(ApiError.csrf());
  }
  return next();
}
