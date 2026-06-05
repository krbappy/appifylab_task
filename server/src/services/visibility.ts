import mongoose, { type FilterQuery, type HydratedDocument } from 'mongoose';
import Post, { type IPost } from '../models/Post';
import Comment, { type IComment } from '../models/Comment';
import ApiError from '../utils/ApiError';

export const visibleTo = (userId: string): FilterQuery<IPost> => ({
  $or: [{ visibility: 'public' }, { 'author.userId': new mongoose.Types.ObjectId(userId) }],
});

export async function getVisiblePostOrThrow(
  viewerId: string,
  postId: string,
): Promise<HydratedDocument<IPost>> {
  const post = await Post.findOne({ _id: postId, isDeleted: false, ...visibleTo(viewerId) });
  if (!post) throw ApiError.notFound('Post not found');
  return post;
}

export async function getVisibleCommentOrThrow(
  viewerId: string,
  commentId: string,
): Promise<{ comment: HydratedDocument<IComment>; post: HydratedDocument<IPost> }> {
  const comment = await Comment.findOne({ _id: commentId, isDeleted: false });
  if (!comment) throw ApiError.notFound('Comment not found');
  const post = await getVisiblePostOrThrow(viewerId, String(comment.postId));
  return { comment, post };
}
