import mongoose, { Schema, type Types } from 'mongoose';
import type { Emoji, TargetType } from '@appify/shared';
import { EMOJIS, TARGET_TYPES } from '../constants';

export interface IReaction {
  targetType: TargetType;
  targetId: Types.ObjectId;
  userId: Types.ObjectId;
  emoji: Emoji;
  createdAt: Date;
  updatedAt: Date;
}

const reactionSchema = new Schema<IReaction>(
  {
    targetType: { type: String, enum: [...TARGET_TYPES], required: true },
    targetId: { type: Schema.Types.ObjectId, required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    emoji: { type: String, enum: [...EMOJIS], required: true },
  },
  { timestamps: true },
);

reactionSchema.index({ userId: 1, targetType: 1, targetId: 1 }, { unique: true });
reactionSchema.index({ targetType: 1, targetId: 1, createdAt: -1, _id: -1 });

export default mongoose.model<IReaction>('Reaction', reactionSchema);
