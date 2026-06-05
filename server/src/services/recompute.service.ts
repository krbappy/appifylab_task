import type { Types, AnyBulkWriteOperation } from 'mongoose';
import type { Emoji, TargetType } from '@appify/shared';
import Post, { type IPost } from '../models/Post';
import Comment, { type IComment } from '../models/Comment';
import Reaction from '../models/Reaction';
import { emptyCounts } from '../models/reactionCounts';

interface CountEntry {
  counts: Record<Emoji, number>;
  total: number;
}

export async function recomputeCounters(): Promise<{ posts: number; comments: number }> {
  const reactionAgg = await Reaction.aggregate<{
    _id: { t: TargetType; id: Types.ObjectId; e: Emoji };
    n: number;
  }>([{ $group: { _id: { t: '$targetType', id: '$targetId', e: '$emoji' }, n: { $sum: 1 } } }]);

  const rmap = new Map<string, CountEntry>();
  for (const row of reactionAgg) {
    const key = `${row._id.t}:${row._id.id}`;
    const entry = rmap.get(key) ?? { counts: emptyCounts(), total: 0 };
    entry.counts[row._id.e] = row.n;
    entry.total += row.n;
    rmap.set(key, entry);
  }

  const commentAgg = await Comment.aggregate<{ _id: Types.ObjectId; total: number; top: number }>([
    { $match: { isDeleted: false } },
    {
      $group: {
        _id: '$postId',
        total: { $sum: 1 },
        top: { $sum: { $cond: [{ $eq: ['$parentId', null] }, 1, 0] } },
      },
    },
  ]);
  const cmap = new Map(commentAgg.map((r) => [String(r._id), { top: r.top, total: r.total }]));

  const replyAgg = await Comment.aggregate<{ _id: Types.ObjectId; n: number }>([
    { $match: { isDeleted: false, parentId: { $ne: null } } },
    { $group: { _id: '$parentId', n: { $sum: 1 } } },
  ]);
  const repmap = new Map(replyAgg.map((r) => [String(r._id), r.n]));

  const posts = await Post.find({}, '_id').lean();
  const postOps: AnyBulkWriteOperation<IPost>[] = posts.map((p) => {
    const r = rmap.get(`post:${p._id}`) ?? { counts: emptyCounts(), total: 0 };
    const c = cmap.get(String(p._id)) ?? { top: 0, total: 0 };
    return {
      updateOne: {
        filter: { _id: p._id },
        update: {
          $set: {
            reactionCounts: r.counts,
            reactionTotal: r.total,
            commentCount: c.top,
            activityCount: c.total,
          },
        },
      },
    };
  });
  if (postOps.length) await Post.bulkWrite(postOps);

  const comments = await Comment.find({}, '_id').lean();
  const commentOps: AnyBulkWriteOperation<IComment>[] = comments.map((c) => {
    const r = rmap.get(`comment:${c._id}`) ?? { counts: emptyCounts(), total: 0 };
    return {
      updateOne: {
        filter: { _id: c._id },
        update: {
          $set: {
            reactionCounts: r.counts,
            reactionTotal: r.total,
            replyCount: repmap.get(String(c._id)) ?? 0,
          },
        },
      },
    };
  });
  if (commentOps.length) await Comment.bulkWrite(commentOps);

  return { posts: postOps.length, comments: commentOps.length };
}
