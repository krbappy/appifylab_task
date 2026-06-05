import { Schema } from 'mongoose';
import type { Emoji } from '@appify/shared';
import { EMOJIS } from '../constants';

const fields: Record<string, unknown> = {};
for (const emoji of EMOJIS) fields[emoji] = { type: Number, default: 0, min: 0 };

export const reactionCountsSchema = new Schema(fields, { _id: false });

export type ReactionCountDoc = Record<Emoji, number>;

export function emptyCounts(): ReactionCountDoc {
  const out = {} as ReactionCountDoc;
  for (const emoji of EMOJIS) out[emoji] = 0;
  return out;
}
