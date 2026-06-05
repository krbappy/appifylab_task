import argon2 from 'argon2';
import type { Request, Response } from 'express';
import type { HydratedDocument } from 'mongoose';
import type { AuthUser } from '@appify/shared';
import User, { type IUser } from '../models/User';
import RefreshToken from '../models/RefreshToken';
import ApiError from '../utils/ApiError';
import { COOKIES } from '../constants';
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  generateJti,
  generateCsrfToken,
  setAccessCookie,
  setRefreshCookie,
  setCsrfCookie,
  clearAuthCookies,
  refreshTtlMs,
} from '../utils/tokens';
import logger from '../utils/logger';
import type { RegisterInput, LoginInput } from '../validators/auth.schema';

type UserDoc = HydratedDocument<IUser>;

const dummyHashPromise = argon2.hash('timing-equalizer-not-a-real-password');

function publicUser(user: UserDoc): AuthUser {
  return {
    id: String(user._id),
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.emailLower,
    avatarUrl: user.avatarUrl ?? null,
  };
}

async function establishSession(res: Response, user: UserDoc): Promise<void> {
  const jti = generateJti();
  await RefreshToken.create({
    _id: jti,
    userId: user._id,
    expiresAt: new Date(Date.now() + refreshTtlMs),
  });
  setAccessCookie(res, signAccessToken(user._id));
  setRefreshCookie(res, signRefreshToken(user._id, jti));
  setCsrfCookie(res, generateCsrfToken());
}

export async function register(req: Request, res: Response): Promise<void> {
  const { firstName, lastName, email, password } = req.body as RegisterInput;

  const passwordHash = await argon2.hash(password, { type: argon2.argon2id });

  let user: UserDoc;
  try {
    user = await User.create({ firstName, lastName, emailLower: email, passwordHash });
  } catch (err) {
    if ((err as { code?: number })?.code === 11000) throw ApiError.conflict('Email already registered');
    throw err;
  }

  await establishSession(res, user);
  logger.info({ userId: String(user._id) }, 'user registered');
  res.status(201).json({ user: publicUser(user) });
}

export async function login(req: Request, res: Response): Promise<void> {
  const { email, password } = req.body as LoginInput;

  const user = await User.findOne({ emailLower: email }).select('+passwordHash');
  const hash = user?.passwordHash || (await dummyHashPromise);
  const valid = await argon2.verify(hash, password).catch(() => false);

  if (!user || !valid) {
    logger.warn({ email }, 'failed login');
    throw ApiError.unauthorized('Invalid email or password');
  }

  await establishSession(res, user);
  logger.info({ userId: String(user._id) }, 'user logged in');
  res.json({ user: publicUser(user) });
}

export async function refresh(req: Request, res: Response): Promise<void> {
  const token = req.cookies?.[COOKIES.REFRESH] as string | undefined;
  if (!token) throw ApiError.unauthorized('No session');

  let payload;
  try {
    payload = verifyRefreshToken(token);
  } catch {
    clearAuthCookies(res);
    throw ApiError.unauthorized('Session expired');
  }

  const row = await RefreshToken.findById(payload.jti);
  if (!row) {
    clearAuthCookies(res);
    throw ApiError.unauthorized('Session expired');
  }

  const user = await User.findById(payload.sub);
  if (!user) {
    await RefreshToken.deleteOne({ _id: payload.jti });
    clearAuthCookies(res);
    throw ApiError.unauthorized('Session expired');
  }

  await RefreshToken.deleteOne({ _id: payload.jti });
  await establishSession(res, user);
  res.json({ user: publicUser(user) });
}

export async function logout(req: Request, res: Response): Promise<void> {
  const token = req.cookies?.[COOKIES.REFRESH] as string | undefined;
  if (token) {
    try {
      const payload = verifyRefreshToken(token);
      await RefreshToken.deleteOne({ _id: payload.jti });
    } catch {
      /* token already invalid — nothing to revoke */
    }
  }
  clearAuthCookies(res);
  res.json({ ok: true });
}

export async function me(req: Request, res: Response): Promise<void> {
  const user = await User.findById(req.user!.id);
  if (!user) throw ApiError.unauthorized('Session expired');
  if (!req.cookies?.[COOKIES.CSRF]) setCsrfCookie(res, generateCsrfToken());
  res.json({ user: publicUser(user) });
}
