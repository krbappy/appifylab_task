export { EMOJIS, TARGET_TYPES, VISIBILITY } from '@appify/shared';

export const API_PREFIX = '/api/v1';

export const COOKIES = {
  ACCESS: 'at',
  REFRESH: 'rt',
  CSRF: 'csrf',
} as const;

export const CSRF_HEADER = 'x-csrf-token';

export const DEFAULT_PAGE_SIZE = 10;
export const MAX_PAGE_SIZE = 50;

export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
export const ALLOWED_IMAGE_MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
