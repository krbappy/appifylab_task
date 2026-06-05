import type { Emoji, ReactionCounts, TargetType, Visibility } from './reactions.ts';

export interface AuthUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  avatarUrl: string | null;
}

export interface PublicAuthor {
  id: string | null;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
}

export interface PostImage {
  url: string;
  thumbUrl: string;
  width: number | null;
  height: number | null;
}

export interface FeedItem {
  id: string;
  author: PublicAuthor;
  text: string;
  image: PostImage | null;
  visibility: Visibility;
  viewerReaction: Emoji | null;
  reactionCounts: ReactionCounts;
  commentCount: number;
  activityCount: number;
  shareCount: number;
  isOwner: boolean;
  createdAt: string;
}

export interface CommentDTO {
  id: string;
  postId: string;
  parentId: string | null;
  author: PublicAuthor;
  text: string;
  viewerReaction: Emoji | null;
  reactionCounts: ReactionCounts;
  replyCount: number;
  isOwner: boolean;
  createdAt: string;
}

export interface ReactorDTO {
  user: PublicAuthor;
  emoji: Emoji;
  reactedAt: string;
}

export interface PageInfo {
  nextCursor: string | null;
  hasMore: boolean;
}

export interface Paginated<T> {
  items: T[];
  pageInfo: PageInfo;
}

export interface ReactionResult {
  target: { type: TargetType; id: string };
  viewerReaction: Emoji | null;
  reactionCounts: ReactionCounts;
}
