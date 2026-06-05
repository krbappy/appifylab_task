import { ZodError } from 'zod';
import jwt from 'jsonwebtoken';
import type { ErrorRequestHandler, Request, Response, NextFunction } from 'express';
import ApiError, { CODE_STATUS } from '../utils/ApiError';
import logger from '../utils/logger';

interface MongoLikeError {
  code?: number;
  name?: string;
}

const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  let apiError: ApiError;

  if (err instanceof ApiError) {
    apiError = err;
  } else if (err instanceof ZodError) {
    apiError = ApiError.badRequest(
      'Validation failed',
      err.issues.map((i) => ({ field: i.path.join('.'), rule: i.code, message: i.message })),
    );
  } else if (err instanceof jwt.JsonWebTokenError) {
    apiError = ApiError.unauthorized('Invalid or expired token');
  } else if ((err as MongoLikeError)?.code === 11000) {
    apiError = ApiError.conflict('That value is already in use');
  } else if ((err as MongoLikeError)?.name === 'CastError') {
    apiError = ApiError.notFound('Resource not found');
  } else {
    apiError = new ApiError('internal_error', 'Something went wrong');
  }

  const status = CODE_STATUS[apiError.code] ?? 500;

  if (status >= 500) {
    logger.error({ err, requestId: req.id }, 'Unhandled error');
  } else {
    logger.warn({ code: apiError.code, requestId: req.id, path: req.originalUrl }, apiError.message);
  }

  res.status(status).json({
    error: {
      code: apiError.code,
      message: apiError.message,
      requestId: req.id,
      ...(apiError.details ? { details: apiError.details } : {}),
    },
  });
};

export default errorHandler;

export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(ApiError.notFound(`Route ${req.method} ${req.originalUrl} not found`));
}
