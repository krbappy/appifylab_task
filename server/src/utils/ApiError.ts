import type { ApiErrorDetail } from '@appify/shared';

export type ErrorCode =
  | 'validation_failed'
  | 'unauthenticated'
  | 'csrf_failed'
  | 'forbidden'
  | 'not_found'
  | 'conflict'
  | 'payload_too_large'
  | 'unsupported_media_type'
  | 'rate_limited'
  | 'internal_error';

export default class ApiError extends Error {
  readonly code: ErrorCode;
  readonly details?: ApiErrorDetail[];

  constructor(code: ErrorCode, message: string, details?: ApiErrorDetail[]) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.details = details;
  }

  static badRequest(message: string, details?: ApiErrorDetail[]) {
    return new ApiError('validation_failed', message, details);
  }

  static unauthorized(message = 'Authentication required') {
    return new ApiError('unauthenticated', message);
  }

  static forbidden(message = 'Not allowed') {
    return new ApiError('forbidden', message);
  }

  static notFound(message = 'Not found') {
    return new ApiError('not_found', message);
  }

  static conflict(message = 'Conflict') {
    return new ApiError('conflict', message);
  }

  static csrf(message = 'CSRF validation failed') {
    return new ApiError('csrf_failed', message);
  }

  static payloadTooLarge(message = 'File too large') {
    return new ApiError('payload_too_large', message);
  }

  static unsupportedMedia(message = 'Unsupported file type') {
    return new ApiError('unsupported_media_type', message);
  }
}

export const CODE_STATUS: Record<ErrorCode, number> = {
  validation_failed: 422,
  unauthenticated: 401,
  csrf_failed: 403,
  forbidden: 403,
  not_found: 404,
  conflict: 409,
  payload_too_large: 413,
  unsupported_media_type: 415,
  rate_limited: 429,
  internal_error: 500,
};
