import mongoose, { Schema, type Types } from 'mongoose';
import type { Emoji, Visibility } from '@appify/shared';
import { VISIBILITY } from '../constants';
import { reactionCountsSchema } from './reactionCounts';

export interface IPostImage {
  publicId: string | null;
  url: string;
  width: number | null;
  height: number | null;
}

export interface IPost {
  author: { userId: Types.ObjectId };
  text: string;
  image: IPostImage | null;
  visibility: Visibility;
  reactionCounts: Record<Emoji, number>;
  reactionTotal: number;
  commentCount: number;
  activityCount: number;
  shareCount: number;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const imageSchema = new Schema<IPostImage>(
  { publicId: String, url: String, width: Number, height: Number },
  { _id: false },
);

const postSchema = new Schema<IPost>(
  {
    author: {
      userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    },
    text: { type: String, default: '', maxlength: 5000, trim: true },
    image: { type: imageSchema, default: null },
    visibility: { type: String, enum: [...VISIBILITY], default: 'public', required: true },

    reactionCounts: { type: reactionCountsSchema, default: () => ({}) },
    reactionTotal: { type: Number, default: 0, min: 0 },
    commentCount: { type: Number, default: 0, min: 0 }, // TOP-LEVEL comments only
    activityCount: { type: Number, default: 0, min: 0 }, // comments + replies
    shareCount: { type: Number, default: 0, min: 0 }, // read-only (sharing out of scope)

    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true },
);

postSchema.index(
  { visibility: 1, createdAt: -1, _id: -1 },
  { partialFilterExpression: { isDeleted: false } },
);
postSchema.index({ 'author.userId': 1, createdAt: -1, _id: -1 });

export default mongoose.model<IPost>('Post', postSchema);
