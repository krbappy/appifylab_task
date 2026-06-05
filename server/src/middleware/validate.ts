import { ZodError, type ZodTypeAny } from 'zod';
import type { RequestHandler } from 'express';
import ApiError from '../utils/ApiError';

interface Schemas {
  params?: ZodTypeAny;
  query?: ZodTypeAny;
  body?: ZodTypeAny;
}

export const validate =
  (schemas: Schemas): RequestHandler =>
  (req, _res, next) => {
    try {
      for (const section of ['params', 'query', 'body'] as const) {
        const schema = schemas[section];
        if (schema) {
          (req as unknown as Record<string, unknown>)[section] = schema.parse(req[section]);
        }
      }
      return next();
    } catch (err) {
      if (err instanceof ZodError) {
        const details = err.issues.map((i) => ({
          field: i.path.join('.') || '(root)',
          rule: i.code,
          message: i.message,
        }));
        return next(ApiError.badRequest('Validation failed', details));
      }
      return next(err);
    }
  };
