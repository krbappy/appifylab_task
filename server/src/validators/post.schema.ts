import { z } from 'zod';
import { VISIBILITY } from '../constants';

export const createPostSchema = z
  .object({
    text: z.string().trim().max(5000).optional().default(''),
    visibility: z.enum(VISIBILITY).optional().default('public'),
  })
  .strict();

export const updatePostSchema = z
  .object({
    text: z.string().trim().max(5000),
  })
  .strict();

export const visibilitySchema = z
  .object({
    visibility: z.enum(VISIBILITY),
  })
  .strict();

export type CreatePostInput = z.infer<typeof createPostSchema>;
