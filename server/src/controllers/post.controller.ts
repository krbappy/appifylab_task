import type { Request, Response } from 'express';
import type { HydratedDocument } from 'mongoose';
import type { FeedItem } from '@appify/shared';
import Post, { type IPost } from '../models/Post';
import Reaction from '../models/Reaction';
import ApiError from '../utils/ApiError';
import { DEFAULT_PAGE_SIZE } from '../constants';
import { uploadImageBuffer, cloudinaryEnabled } from '../config/cloudinary';
import { decodeCursor, encodeCursor, keysetFilter } from '../utils/cursor';
import { authorMap, viewerReactionMap } from '../services/hydrate';
import { serializePost } from '../services/serialize';
import { getVisiblePostOrThrow } from '../services/visibility';
import type { CreatePostInput } from '../validators/post.schema';

type PostDoc = HydratedDocument<IPost>;
type PageQuery = { cursor?: string; limit?: number };

async function ownedPostOrThrow(viewerId: string, postId: string): Promise<PostDoc> {
  const post = await Post.findOne({ _id: postId, 'author.userId': viewerId, isDeleted: false });
  if (!post) throw ApiError.notFound('Post not found');
  return post;
}

async function hydrateOne(post: PostDoc, viewerId: string): Promise<FeedItem> {
  const [authors, reactions] = await Promise.all([
    authorMap([post.author.userId]),
    viewerReactionMap(viewerId, 'post', [post._id]),
  ]);
  return serializePost(post, {
    viewerId,
    author: authors.get(String(post.author.userId)),
    viewerReaction: reactions.get(String(post._id)) ?? null,
  });
}

export async function createPost(req: Request, res: Response): Promise<void> {
  const viewerId = req.user!.id;
  const { text, visibility } = req.body as CreatePostInput;

  if (!text?.trim() && !req.file) {
    throw ApiError.badRequest('A post needs text or an image');
  }

  let image = null;
  if (req.file) {
    if (!cloudinaryEnabled) {
      throw ApiError.badRequest('Image uploads are not configured on this server');
    }
    image = await uploadImageBuffer(req.file.buffer);
  }

  const post = await Post.create({
    author: { userId: viewerId },
    text: text ?? '',
    image,
    visibility,
  });

  res.status(201).json({ post: await hydrateOne(post, viewerId) });
}

export async function getFeed(req: Request, res: Response): Promise<void> {
  const viewerId = req.user!.id;
  const query = req.query as PageQuery;
  const limit = query.limit || DEFAULT_PAGE_SIZE;
  const cursor = decodeCursor(query.cursor);

  const rows = await Post.find({
    visibility: 'public',
    isDeleted: false,
    ...keysetFilter(cursor),
  })
    .sort({ createdAt: -1, _id: -1 })
    .limit(limit + 1)
    .lean();

  const hasMore = rows.length > limit;
  const items = hasMore ? rows.slice(0, limit) : rows;

  const [authors, reactions] = await Promise.all([
    authorMap(items.map((p) => p.author.userId)),
    viewerReactionMap(viewerId, 'post', items.map((p) => p._id)),
  ]);

  const serialized = items.map((p) =>
    serializePost(p, {
      viewerId,
      author: authors.get(String(p.author.userId)),
      viewerReaction: reactions.get(String(p._id)) ?? null,
    }),
  );

  res.json({
    items: serialized,
    pageInfo: {
      nextCursor: hasMore ? encodeCursor(items[items.length - 1]) : null,
      hasMore,
    },
  });
}

export async function getPost(req: Request, res: Response): Promise<void> {
  const viewerId = req.user!.id;
  const post = await getVisiblePostOrThrow(viewerId, req.params.id);
  res.json({ post: await hydrateOne(post, viewerId) });
}

export async function updatePost(req: Request, res: Response): Promise<void> {
  const viewerId = req.user!.id;
  const post = await ownedPostOrThrow(viewerId, req.params.id);
  post.text = (req.body as { text: string }).text;
  await post.save();
  res.json({ post: await hydrateOne(post, viewerId) });
}

export async function setVisibility(req: Request, res: Response): Promise<void> {
  const viewerId = req.user!.id;
  const post = await ownedPostOrThrow(viewerId, req.params.id);
  post.visibility = (req.body as { visibility: 'public' | 'private' }).visibility;
  await post.save();
  res.json({ post: await hydrateOne(post, viewerId) });
}

export async function deletePost(req: Request, res: Response): Promise<void> {
  const viewerId = req.user!.id;
  const post = await ownedPostOrThrow(viewerId, req.params.id);
  post.isDeleted = true;
  await post.save();
  await Reaction.deleteMany({ targetType: 'post', targetId: post._id });
  res.json({ ok: true });
}
