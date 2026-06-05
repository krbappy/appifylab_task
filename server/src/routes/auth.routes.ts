import { Router } from 'express';
import asyncHandler from '../utils/asyncHandler';
import { validate } from '../middleware/validate';
import requireAuth from '../middleware/requireAuth';
import csrfProtection from '../middleware/csrf';
import { authLimiter } from '../middleware/rateLimit';
import { registerSchema, loginSchema } from '../validators/auth.schema';
import * as auth from '../controllers/auth.controller';

const router = Router();

router.post('/register', authLimiter, validate({ body: registerSchema }), asyncHandler(auth.register));
router.post('/login', authLimiter, validate({ body: loginSchema }), asyncHandler(auth.login));
router.post('/refresh', authLimiter, asyncHandler(auth.refresh));
router.post('/logout', csrfProtection, asyncHandler(auth.logout));
router.get('/me', requireAuth, asyncHandler(auth.me));

export default router;
