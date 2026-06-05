export const EMOJIS = ['like', 'love', 'haha', 'wow', 'sad', 'angry'] as const;
export type Emoji = (typeof EMOJIS)[number];

export const TARGET_TYPES = ['post', 'comment'] as const;
export type TargetType = (typeof TARGET_TYPES)[number];

export const VISIBILITY = ['public', 'private'] as const;
export type Visibility = (typeof VISIBILITY)[number];

export type ReactionCounts = Record<Emoji, number> & { total: number };
