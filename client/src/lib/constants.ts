import type { Emoji } from '@appify/shared';

export interface EmojiMeta {
  key: Emoji;
  label: string;
  glyph: string;
}

export const EMOJIS: EmojiMeta[] = [
  { key: 'like', label: 'Like', glyph: '👍' },
  { key: 'love', label: 'Love', glyph: '❤️' },
  { key: 'haha', label: 'Haha', glyph: '😆' },
  { key: 'wow', label: 'Wow', glyph: '😮' },
  { key: 'sad', label: 'Sad', glyph: '😢' },
  { key: 'angry', label: 'Angry', glyph: '😡' },
];

export const EMOJI_MAP = Object.fromEntries(EMOJIS.map((e) => [e.key, e])) as Record<Emoji, EmojiMeta>;

export const DEFAULT_AVATAR = '/assets/images/profile.png';
