import mongoose, { Schema, type Types } from 'mongoose';
import type { Emoji } from '@appify/shared';
import { reactionCountsSchema } from './reactionCounts';

export interface IComment {
  postId: Types.ObjectId;
  parentId: Types.ObjectId | null;
  author: { userId: Types.ObjectId };
  text: string;
  reactionCounts: Record<Emoji, number>;
  reactionTotal: number;
  replyCount: number;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const commentSchema = new Schema<IComment>(
  {
    postId: { type: Schema.Types.ObjectId, ref: 'Post', required: true },
    parentId: { type: Schema.Types.ObjectId, ref: 'Comment', default: null },
    author: {
      userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    },
    text: { type: String, required: true, maxlength: 2000, trim: true },

    reactionCounts: { type: reactionCountsSchema, default: () => ({}) },
    reactionTotal: { type: Number, default: 0, min: 0 },
    replyCount: { type: Number, default: 0, min: 0 }, // meaningful on top-level only

    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true },
);

commentSchema.index({ postId: 1, parentId: 1, createdAt: -1, _id: -1 });
commentSchema.index({ parentId: 1, createdAt: 1, _id: 1 });
commentSchema.index({ 'author.userId': 1 });

export default mongoose.model<IComment>('Comment', commentSchema);
