import { v2 as cloudinary, type UploadApiResponse } from 'cloudinary';
import env, { cloudinaryEnabled } from './env';
import logger from '../utils/logger';

if (cloudinaryEnabled) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
  logger.info('Cloudinary configured');
} else {
  logger.warn('Cloudinary credentials missing — image uploads are disabled (text-only posts still work)');
}

export interface UploadedImage {
  publicId: string;
  url: string;
  width: number;
  height: number;
}

export function uploadImageBuffer(
  buffer: Buffer,
  { folder = 'appify/posts' }: { folder?: string } = {},
): Promise<UploadedImage> {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        allowed_formats: ['jpg', 'jpeg', 'png', 'webp', 'gif'],
      },
      (error, result?: UploadApiResponse) => {
        if (error || !result) return reject(error ?? new Error('Upload failed'));
        resolve({
          publicId: result.public_id,
          url: result.secure_url,
          width: result.width,
          height: result.height,
        });
      },
    );
    stream.end(buffer);
  });
}

export { cloudinary, cloudinaryEnabled };
