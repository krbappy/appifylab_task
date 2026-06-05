import type { Request, Response } from 'express';
import type { Emoji, ReactorDTO, TargetType } from '@appify/shared';
import Reaction from '../models/Reaction';
import { DEFAULT_PAGE_SIZE } from '../constants';
import { decodeCursor, encodeCursor, keysetFilter } from '../utils/cursor';
import { authorMap } from '../services/hydrate';
import { applyReaction } from '../services/reaction.service';
import { getVisiblePostOrThrow, getVisibleCommentOrThrow } from '../services/visibility';

const DELETED_USER = { id: null, firstName: 'Deleted', lastName: 'User', avatarUrl: null };

async function assertTargetVisible(viewerId: string, targetType: TargetType, targetId: string): Promise<void> {
  if (targetType === 'post') await getVisiblePostOrThrow(viewerId, targetId);
  else await getVisibleCommentOrThrow(viewerId, targetId);
}

type ReactionParams = { targetType: TargetType; targetId: string };

export async function setReaction(req: Request, res: Response): Promise<void> {
  const viewerId = req.user!.id;
  const { targetType, targetId } = req.params as ReactionParams;
  await assertTargetVisible(viewerId, targetType, targetId);

  const result = await applyReaction({
    userId: viewerId,
    targetType,
    targetId,
    action: 'set',
    emoji: (req.body as { emoji: Emoji }).emoji,
  });

  res.json({ target: { type: targetType, id: targetId }, ...result });
}

export async function removeReaction(req: Request, res: Response): Promise<void> {
  const viewerId = req.user!.id;
  const { targetType, targetId } = req.params as ReactionParams;
  await assertTargetVisible(viewerId, targetType, targetId);

  const result = await applyReaction({ userId: viewerId, targetType, targetId, action: 'remove' });
  res.json({ target: { type: targetType, id: targetId }, ...result });
}

export async function whoReacted(req: Request, res: Response): Promise<void> {
  const viewerId = req.user!.id;
  const { targetType, targetId } = req.params as ReactionParams;
  await assertTargetVisible(viewerId, targetType, targetId);

  const query = req.query as { cursor?: string; emoji?: Emoji };
  const cursor = decodeCursor(query.cursor);

  const rows = await Reaction.find({
    targetType,
    targetId,
    ...(query.emoji ? { emoji: query.emoji } : {}),
    ...keysetFilter(cursor),
  })
    .sort({ createdAt: -1, _id: -1 })
    .limit(DEFAULT_PAGE_SIZE + 1)
    .lean();

  const hasMore = rows.length > DEFAULT_PAGE_SIZE;
  const items = hasMore ? rows.slice(0, DEFAULT_PAGE_SIZE) : rows;
  const authors = await authorMap(items.map((r) => r.userId));

  const reactors: ReactorDTO[] = items.map((r) => ({
    user: authors.get(String(r.userId)) ?? DELETED_USER,
    emoji: r.emoji,
    reactedAt: new Date(r.createdAt).toISOString(),
  }));

  res.json({
    items: reactors,
    pageInfo: { nextCursor: hasMore ? encodeCursor(items[items.length - 1]) : null, hasMore },
  });
}
