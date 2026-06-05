import { Router } from 'express';
import asyncHandler from '../utils/asyncHandler';
import { validate } from '../middleware/validate';
import requireAuth from '../middleware/requireAuth';
import csrfProtection from '../middleware/csrf';
import { writeLimiter } from '../middleware/rateLimit';
import { reactionParams, setReactionSchema, whoReactedQuery } from '../validators/reaction.schema';
import * as reaction from '../controllers/reaction.controller';

const router = Router();
router.use(requireAuth);

router.get(
  '/:targetType/:targetId',
  validate({ params: reactionParams, query: whoReactedQuery }),
  asyncHandler(reaction.whoReacted),
);
router.put(
  '/:targetType/:targetId',
  csrfProtection,
  writeLimiter,
  validate({ params: reactionParams, body: setReactionSchema }),
  asyncHandler(reaction.setReaction),
);
router.delete(
  '/:targetType/:targetId',
  csrfProtection,
  writeLimiter,
  validate({ params: reactionParams }),
  asyncHandler(reaction.removeReaction),
);

export default router;
