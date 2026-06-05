import { Router } from 'express';
import asyncHandler from '../utils/asyncHandler';
import { validate } from '../middleware/validate';
import requireAuth from '../middleware/requireAuth';
import csrfProtection from '../middleware/csrf';
import { writeLimiter } from '../middleware/rateLimit';
import { idParam, paginationQuery } from '../validators/common';
import { createCommentSchema } from '../validators/comment.schema';
import * as comment from '../controllers/comment.controller';

const router = Router();
router.use(requireAuth);

router.get(
  '/:id/replies',
  validate({ params: idParam, query: paginationQuery }),
  asyncHandler(comment.listReplies),
);
router.post(
  '/:id/replies',
  csrfProtection,
  writeLimiter,
  validate({ params: idParam, body: createCommentSchema }),
  asyncHandler(comment.createReply),
);
router.delete('/:id', csrfProtection, writeLimiter, validate({ params: idParam }), asyncHandler(comment.deleteComment));

export default router;
