import mongoose, { type ClientSession, type Model } from 'mongoose';
import type { Emoji, ReactionCounts, TargetType } from '@appify/shared';
import Reaction from '../models/Reaction';
import Post from '../models/Post';
import Comment from '../models/Comment';
import { buildReactionCounts } from './hydrate';

const modelFor = (targetType: TargetType): Model<unknown> =>
  (targetType === 'post' ? Post : Comment) as unknown as Model<unknown>;

interface ReactionInput {
  userId: string;
  targetType: TargetType;
  targetId: string;
  action: 'set' | 'remove';
  emoji?: Emoji;
}

interface ReactionOutcome {
  viewerReaction: Emoji | null;
  reactionCounts: ReactionCounts;
}

function isTxnUnsupported(err: unknown): boolean {
  const e = err as { code?: number; codeName?: string; message?: string };
  const msg = String(e?.message || '');
  return (
    e?.code === 20 ||
    e?.codeName === 'IllegalOperation' ||
    /Transaction numbers are only allowed on a replica set/i.test(msg) ||
    /Transactions are not supported/i.test(msg)
  );
}

async function doWork(input: ReactionInput, session: ClientSession | null): Promise<ReactionOutcome> {
  const { userId, targetType, targetId, action, emoji } = input;
  const Target = modelFor(targetType);
  const opts = session ? { session } : {};

  const prev = await Reaction.findOne({ userId, targetType, targetId }, null, opts);
  const inc: Record<string, number> = {};
  let viewerReaction: Emoji | null;

  if (action === 'remove') {
    if (prev) {
      await Reaction.deleteOne({ _id: prev._id }, opts);
      inc[`reactionCounts.${prev.emoji}`] = -1;
      inc.reactionTotal = -1;
    }
    viewerReaction = null;
  } else {
    const next = emoji as Emoji;
    if (!prev) {
      await new Reaction({ userId, targetType, targetId, emoji: next }).save(
        session ? { session } : undefined,
      );
      inc[`reactionCounts.${next}`] = 1;
      inc.reactionTotal = 1;
    } else if (prev.emoji !== next) {
      await Reaction.updateOne({ _id: prev._id }, { $set: { emoji: next } }, opts);
      inc[`reactionCounts.${prev.emoji}`] = -1;
      inc[`reactionCounts.${next}`] = 1;
    }
    viewerReaction = next;
  }

  if (Object.keys(inc).length) {
    await Target.updateOne({ _id: targetId }, { $inc: inc }, opts);
  }

  const fresh = (await Target.findById(targetId, 'reactionCounts', opts).lean()) as {
    reactionCounts?: Partial<Record<Emoji, number>>;
  } | null;
  return { viewerReaction, reactionCounts: buildReactionCounts(fresh?.reactionCounts) };
}

export async function applyReaction(input: ReactionInput): Promise<ReactionOutcome> {
  const session = await mongoose.startSession();
  try {
    let result: ReactionOutcome | undefined;
    await session.withTransaction(async () => {
      result = await doWork(input, session);
    });
    return result as ReactionOutcome;
  } catch (err) {
    if (isTxnUnsupported(err)) return doWork(input, null);
    if ((err as { code?: number })?.code === 11000) {
      const Target = modelFor(input.targetType);
      const fresh = (await Target.findById(input.targetId, 'reactionCounts').lean()) as {
        reactionCounts?: Partial<Record<Emoji, number>>;
      } | null;
      return {
        viewerReaction: input.action === 'remove' ? null : (input.emoji as Emoji),
        reactionCounts: buildReactionCounts(fresh?.reactionCounts),
      };
    }
    throw err;
  } finally {
    await session.endSession();
  }
}
