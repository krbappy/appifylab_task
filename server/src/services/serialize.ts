import type { Types } from 'mongoose';
import type { CommentDTO, Emoji, FeedItem, PublicAuthor } from '@appify/shared';
import type { IPost } from '../models/Post';
import type { IComment } from '../models/Comment';
import { buildReactionCounts } from './hydrate';
import { feedImage, thumbImage } from '../utils/cloudinaryUrl';

type PostLike = IPost & { _id: Types.ObjectId };
type CommentLike = IComment & { _id: Types.ObjectId };

interface PostCtx {
  viewerId: string;
  author?: PublicAuthor;
  viewerReaction: Emoji | null;
}

const DELETED_AUTHOR: PublicAuthor = { id: null, firstName: 'Deleted', lastName: 'User', avatarUrl: null };

export function serializePost(post: PostLike, { viewerId, author, viewerReaction }: PostCtx): FeedItem {
  return {
    id: String(post._id),
    author: author ?? DELETED_AUTHOR,
    text: post.text,
    image: post.image
      ? {
          url: feedImage(post.image.url),
          thumbUrl: thumbImage(post.image.url),
          width: post.image.width ?? null,
          height: post.image.height ?? null,
        }
      : null,
    visibility: post.visibility,
    viewerReaction: viewerReaction ?? null,
    reactionCounts: buildReactionCounts(post.reactionCounts),
    commentCount: post.commentCount ?? 0,
    activityCount: post.activityCount ?? 0,
    shareCount: post.shareCount ?? 0,
    isOwner: String(post.author.userId) === String(viewerId),
    createdAt: new Date(post.createdAt).toISOString(),
  };
}

export function serializeComment(comment: CommentLike, { viewerId, author, viewerReaction }: PostCtx): CommentDTO {
  return {
    id: String(comment._id),
    postId: String(comment.postId),
    parentId: comment.parentId ? String(comment.parentId) : null,
    author: author ?? DELETED_AUTHOR,
    text: comment.text,
    viewerReaction: viewerReaction ?? null,
    reactionCounts: buildReactionCounts(comment.reactionCounts),
    replyCount: comment.replyCount ?? 0,
    isOwner: String(comment.author.userId) === String(viewerId),
    createdAt: new Date(comment.createdAt).toISOString(),
  };
}
