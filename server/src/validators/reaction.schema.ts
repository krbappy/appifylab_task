import { z } from 'zod';
import { EMOJIS, TARGET_TYPES, MAX_PAGE_SIZE } from '../constants';
import { objectId } from './common';

export const reactionParams = z.object({
  targetType: z.enum(TARGET_TYPES),
  targetId: objectId,
});

export const setReactionSchema = z
  .object({
    emoji: z.enum(EMOJIS),
  })
  .strict();

export const whoReactedQuery = z.object({
  cursor: z.string().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).optional(),
  emoji: z.enum(EMOJIS).optional(),
});
