import multer from 'multer';
import type { Request, Response, NextFunction } from 'express';
import { ALLOWED_IMAGE_MIME, MAX_IMAGE_BYTES } from '../constants';
import ApiError from '../utils/ApiError';

const multerUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_IMAGE_MIME.includes(file.mimetype)) return cb(null, true);
    return cb(ApiError.unsupportedMedia('Only JPG, PNG, WebP or GIF images are allowed'));
  },
}).single('image');

export default function postImageUpload(req: Request, res: Response, next: NextFunction): void {
  multerUpload(req, res, (err: unknown) => {
    if (!err) return next();
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return next(ApiError.payloadTooLarge('Image exceeds the 8 MB limit'));
      }
      return next(ApiError.badRequest(`Upload error: ${err.message}`));
    }
    return next(err);
  });
}
