import type { Request, Response } from 'express';
import type { Types } from 'mongoose';
import type { CommentDTO } from '@appify/shared';
import Post from '../models/Post';
import Comment, { type IComment } from '../models/Comment';
import Reaction from '../models/Reaction';
import ApiError from '../utils/ApiError';
import { DEFAULT_PAGE_SIZE } from '../constants';
import { decodeCursor, encodeCursor, keysetFilter, keysetFilterAsc } from '../utils/cursor';
import { authorMap, viewerReactionMap } from '../services/hydrate';
import { serializeComment } from '../services/serialize';
import { getVisiblePostOrThrow, getVisibleCommentOrThrow } from '../services/visibility';
import type { CreateCommentInput } from '../validators/comment.schema';

type CommentLike = IComment & { _id: Types.ObjectId };
type PageQuery = { cursor?: string; limit?: number };

async function hydrateAndSerialize(viewerId: string, rows: CommentLike[]): Promise<CommentDTO[]> {
  const [authors, reactions] = await Promise.all([
    authorMap(rows.map((c) => c.author.userId)),
    viewerReactionMap(viewerId, 'comment', rows.map((c) => c._id)),
  ]);
  return rows.map((c) =>
    serializeComment(c, {
      viewerId,
      author: authors.get(String(c.author.userId)),
      viewerReaction: reactions.get(String(c._id)) ?? null,
    }),
  );
}

export async function listComments(req: Request, res: Response): Promise<void> {
  const viewerId = req.user!.id;
  await getVisiblePostOrThrow(viewerId, req.params.id);
  const query = req.query as PageQuery;
  const limit = query.limit || DEFAULT_PAGE_SIZE;
  const cursor = decodeCursor(query.cursor);

  const rows = await Comment.find({
    postId: req.params.id,
    parentId: null,
    isDeleted: false,
    ...keysetFilter(cursor),
  })
    .sort({ createdAt: -1, _id: -1 })
    .limit(limit + 1)
    .lean();

  const hasMore = rows.length > limit;
  const items = hasMore ? rows.slice(0, limit) : rows;

  res.json({
    items: await hydrateAndSerialize(viewerId, items),
    pageInfo: { nextCursor: hasMore ? encodeCursor(items[items.length - 1]) : null, hasMore },
  });
}

export async function createComment(req: Request, res: Response): Promise<void> {
  const viewerId = req.user!.id;
  const post = await getVisiblePostOrThrow(viewerId, req.params.id);

  const comment = await Comment.create({
    postId: post._id,
    parentId: null,
    author: { userId: viewerId },
    text: (req.body as CreateCommentInput).text,
  });
  await Post.updateOne({ _id: post._id }, { $inc: { commentCount: 1, activityCount: 1 } });

  const [serialized] = await hydrateAndSerialize(viewerId, [comment.toObject() as CommentLike]);
  res.status(201).json({ comment: serialized });
}

export async function listReplies(req: Request, res: Response): Promise<void> {
  const viewerId = req.user!.id;
  await getVisibleCommentOrThrow(viewerId, req.params.id);
  const query = req.query as PageQuery;
  const limit = query.limit || DEFAULT_PAGE_SIZE;
  const cursor = decodeCursor(query.cursor);

  const rows = await Comment.find({
    parentId: req.params.id,
    isDeleted: false,
    ...keysetFilterAsc(cursor),
  })
    .sort({ createdAt: 1, _id: 1 })
    .limit(limit + 1)
    .lean();

  const hasMore = rows.length > limit;
  const items = hasMore ? rows.slice(0, limit) : rows;

  res.json({
    items: await hydrateAndSerialize(viewerId, items),
    pageInfo: { nextCursor: hasMore ? encodeCursor(items[items.length - 1]) : null, hasMore },
  });
}

export async function createReply(req: Request, res: Response): Promise<void> {
  const viewerId = req.user!.id;
  const { comment: parent, post } = await getVisibleCommentOrThrow(viewerId, req.params.id);

  if (parent.parentId) throw ApiError.badRequest('You can only reply to a top-level comment');

  const reply = await Comment.create({
    postId: post._id,
    parentId: parent._id,
    author: { userId: viewerId },
    text: (req.body as CreateCommentInput).text,
  });
  await Promise.all([
    Comment.updateOne({ _id: parent._id }, { $inc: { replyCount: 1 } }),
    Post.updateOne({ _id: post._id }, { $inc: { activityCount: 1 } }),
  ]);

  const [serialized] = await hydrateAndSerialize(viewerId, [reply.toObject() as CommentLike]);
  res.status(201).json({ comment: serialized });
}

export async function deleteComment(req: Request, res: Response): Promise<void> {
  const viewerId = req.user!.id;
  const comment = await Comment.findOne({ _id: req.params.id, isDeleted: false });
  if (!comment) throw ApiError.notFound('Comment not found');

  const post = await Post.findById(comment.postId);
  if (!post) throw ApiError.notFound('Comment not found');

  const isCommentAuthor = String(comment.author.userId) === String(viewerId);
  const isPostOwner = String(post.author.userId) === String(viewerId);
  if (!isCommentAuthor && !isPostOwner) throw ApiError.forbidden('You cannot delete this comment');

  const reactionTargetIds: Types.ObjectId[] = [comment._id];

  if (comment.parentId) {
    comment.isDeleted = true;
    await comment.save();
    await Promise.all([
      Comment.updateOne({ _id: comment.parentId }, { $inc: { replyCount: -1 } }),
      Post.updateOne({ _id: post._id }, { $inc: { activityCount: -1 } }),
    ]);
  } else {
    comment.isDeleted = true;
    await comment.save();
    const liveReplyIds = await Comment.find({ parentId: comment._id, isDeleted: false }, { _id: 1 }).lean();
    reactionTargetIds.push(...liveReplyIds.map((r) => r._id));
    const result = await Comment.updateMany(
      { parentId: comment._id, isDeleted: false },
      { $set: { isDeleted: true } },
    );
    await Post.updateOne(
      { _id: post._id },
      { $inc: { commentCount: -1, activityCount: -(1 + result.modifiedCount) } },
    );
  }

  await Reaction.deleteMany({ targetType: 'comment', targetId: { $in: reactionTargetIds } });
  res.json({ ok: true });
}
