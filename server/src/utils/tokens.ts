import crypto from 'node:crypto';
import jwt, { type JwtPayload, type SignOptions } from 'jsonwebtoken';
import type { Response, CookieOptions } from 'express';
import type { Types } from 'mongoose';
import env from '../config/env';
import { API_PREFIX, COOKIES } from '../constants';
import { durationToMs } from './duration';

const ALG = 'HS512' as const;

type Id = string | Types.ObjectId;
type AccessPayload = JwtPayload & { sub: string };
type RefreshPayload = JwtPayload & { sub: string; jti: string };

const signOpts = (ttl: string): SignOptions => ({
  algorithm: ALG,
  expiresIn: ttl as unknown as number,
});

export function signAccessToken(userId: Id): string {
  return jwt.sign({ sub: String(userId) }, env.JWT_ACCESS_SECRET, signOpts(env.ACCESS_TOKEN_TTL));
}

export function signRefreshToken(userId: Id, jti: string): string {
  return jwt.sign({ sub: String(userId), jti }, env.JWT_REFRESH_SECRET, signOpts(env.REFRESH_TOKEN_TTL));
}

export function verifyAccessToken(token: string): AccessPayload {
  return jwt.verify(token, env.JWT_ACCESS_SECRET, { algorithms: [ALG] }) as AccessPayload;
}

export function verifyRefreshToken(token: string): RefreshPayload {
  return jwt.verify(token, env.JWT_REFRESH_SECRET, { algorithms: [ALG] }) as RefreshPayload;
}

export function generateJti(): string {
  return crypto.randomBytes(16).toString('hex');
}

export function generateCsrfToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

const base = { secure: env.COOKIE_SECURE, sameSite: env.COOKIE_SAMESITE };
const accessCookieOpts: CookieOptions = { ...base, httpOnly: true, path: '/' };
const refreshCookieOpts: CookieOptions = { ...base, httpOnly: true, path: `${API_PREFIX}/auth` };
const csrfCookieOpts: CookieOptions = { ...base, httpOnly: false, path: '/' };

export function setAccessCookie(res: Response, accessToken: string): void {
  res.cookie(COOKIES.ACCESS, accessToken, { ...accessCookieOpts, maxAge: durationToMs(env.ACCESS_TOKEN_TTL) });
}

export function setRefreshCookie(res: Response, refreshToken: string): void {
  res.cookie(COOKIES.REFRESH, refreshToken, { ...refreshCookieOpts, maxAge: durationToMs(env.REFRESH_TOKEN_TTL) });
}

export function setCsrfCookie(res: Response, csrfToken: string): void {
  res.cookie(COOKIES.CSRF, csrfToken, { ...csrfCookieOpts, maxAge: durationToMs(env.REFRESH_TOKEN_TTL) });
}

export function clearAuthCookies(res: Response): void {
  res.clearCookie(COOKIES.ACCESS, accessCookieOpts);
  res.clearCookie(COOKIES.REFRESH, refreshCookieOpts);
  res.clearCookie(COOKIES.CSRF, csrfCookieOpts);
}

export const refreshTtlMs = durationToMs(env.REFRESH_TOKEN_TTL);
