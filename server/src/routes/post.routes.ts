import { Router } from 'express';
import asyncHandler from '../utils/asyncHandler';
import { validate } from '../middleware/validate';
import requireAuth from '../middleware/requireAuth';
import csrfProtection from '../middleware/csrf';
import { writeLimiter } from '../middleware/rateLimit';
import postImageUpload from '../middleware/upload';
import { idParam, paginationQuery } from '../validators/common';
import { createPostSchema, updatePostSchema, visibilitySchema } from '../validators/post.schema';
import { createCommentSchema } from '../validators/comment.schema';
import * as post from '../controllers/post.controller';
import * as comment from '../controllers/comment.controller';

const router = Router();
router.use(requireAuth);

router.get('/feed', validate({ query: paginationQuery }), asyncHandler(post.getFeed));

router.post(
  '/',
  csrfProtection,
  writeLimiter,
  postImageUpload,
  validate({ body: createPostSchema }),
  asyncHandler(post.createPost),
);

router.get('/:id', validate({ params: idParam }), asyncHandler(post.getPost));
router.patch(
  '/:id',
  csrfProtection,
  writeLimiter,
  validate({ params: idParam, body: updatePostSchema }),
  asyncHandler(post.updatePost),
);
router.patch(
  '/:id/visibility',
  csrfProtection,
  writeLimiter,
  validate({ params: idParam, body: visibilitySchema }),
  asyncHandler(post.setVisibility),
);
router.delete('/:id', csrfProtection, writeLimiter, validate({ params: idParam }), asyncHandler(post.deletePost));

router.get(
  '/:id/comments',
  validate({ params: idParam, query: paginationQuery }),
  asyncHandler(comment.listComments),
);
router.post(
  '/:id/comments',
  csrfProtection,
  writeLimiter,
  validate({ params: idParam, body: createCommentSchema }),
  asyncHandler(comment.createComment),
);

export default router;
