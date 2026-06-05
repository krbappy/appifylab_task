import type { Types } from 'mongoose';
import type { Emoji, PublicAuthor, ReactionCounts, TargetType } from '@appify/shared';
import Reaction from '../models/Reaction';
import User from '../models/User';
import { EMOJIS } from '../constants';
import { emptyCounts } from '../models/reactionCounts';
import { avatarImage } from '../utils/cloudinaryUrl';

type Id = Types.ObjectId | string;

export async function viewerReactionMap(
  viewerId: string,
  targetType: TargetType,
  ids: Id[],
): Promise<Map<string, Emoji>> {
  if (!ids.length) return new Map();
  const rows = await Reaction.find(
    { userId: viewerId, targetType, targetId: { $in: ids } },
    { targetId: 1, emoji: 1 },
  ).lean();
  return new Map(rows.map((r) => [String(r.targetId), r.emoji]));
}

export async function authorMap(userIds: Id[]): Promise<Map<string, PublicAuthor>> {
  const uniq = [...new Set(userIds.map(String))];
  if (!uniq.length) return new Map();
  const users = await User.find({ _id: { $in: uniq } }, 'firstName lastName avatarUrl').lean();
  return new Map(
    users.map((u) => [
      String(u._id),
      {
        id: String(u._id),
        firstName: u.firstName,
        lastName: u.lastName,
        avatarUrl: u.avatarUrl ? avatarImage(u.avatarUrl) : null,
      },
    ]),
  );
}

export function buildReactionCounts(counts: Partial<Record<Emoji, number>> | undefined): ReactionCounts {
  const out: ReactionCounts = { ...emptyCounts(), total: 0 };
  let total = 0;
  for (const e of EMOJIS) {
    out[e] = Math.max(0, counts?.[e] ?? 0);
    total += out[e];
  }
  out.total = total;
  return out;
}
