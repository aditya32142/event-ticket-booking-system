import { v2 as cloudinary } from 'cloudinary';
import { ValidationError } from '../domain/errors.js';

const DATA_URL_RE = /^data:(image\/(?:png|jpeg|jpg|webp|avif));base64,([A-Za-z0-9+/=]+)$/i;
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export interface CloudinaryConfig {
  cloudName?: string;
  apiKey?: string;
  apiSecret?: string;
}

export interface UploadImageResult {
  imageUrl: string | null;
  publicId: string | null;
  fallback: boolean;
  warning?: string;
}

export function extractCloudinaryPublicId(url: string | null | undefined): string | null {
  if (!url || !url.includes('res.cloudinary.com') || !url.includes('/upload/')) {
    return null;
  }
  try {
    const afterUpload = url.split('/upload/')[1];
    if (!afterUpload) return null;
    const withoutVersion = afterUpload.replace(/^(?:[^/]+,)*[^/]+\//, (seg) =>
      seg.startsWith('v') && /^v\d+\/$/.test(seg) ? '' : seg,
    );
    const cleaned = withoutVersion.replace(/^v\d+\//, '');
    const noExt = cleaned.replace(/\.[a-z0-9]+$/i, '');
    return noExt.startsWith('eventix/events/') ? noExt : null;
  } catch {
    return null;
  }
}

export class CloudinaryService {
  private readonly isConfigured: boolean;

  constructor(config: CloudinaryConfig = {}) {
    const cloudName = config.cloudName;
    const apiKey = config.apiKey;
    const apiSecret = config.apiSecret;
    this.isConfigured = Boolean(cloudName && apiKey && apiSecret);

    if (this.isConfigured) {
      cloudinary.config({
        cloud_name: cloudName,
        api_key: apiKey,
        api_secret: apiSecret,
        secure: true,
      });
    }
  }

  async uploadEventImage(
    dataUrl: string,
    options: { existingUrl?: string | null } = {},
  ): Promise<UploadImageResult> {
    const match = DATA_URL_RE.exec(dataUrl.trim());
    if (!match) {
      throw new ValidationError(
        'Image must be a valid PNG, JPEG, WebP, or AVIF file.',
        [{ field: 'dataUrl', message: 'Unsupported image format' }],
      );
    }

    const base64Body = match[2] ?? '';
    const byteLength = Buffer.byteLength(base64Body, 'base64');
    if (byteLength === 0 || byteLength > MAX_UPLOAD_BYTES) {
      throw new ValidationError(
        'Image size must be between 1 byte and 5 MB.',
        [{ field: 'dataUrl', message: 'Image exceeds 5 MB limit' }],
      );
    }

    if (!this.isConfigured) {
      return {
        imageUrl: options.existingUrl ?? null,
        publicId: null,
        fallback: true,
        warning: 'Cloudinary not configured; preserved existing or default image.',
      };
    }

    try {
      const result = await cloudinary.uploader.upload(dataUrl, {
        folder: 'eventix/events',
        resource_type: 'image',
        overwrite: false,
      });

      const oldPublicId = extractCloudinaryPublicId(options.existingUrl);
      if (oldPublicId && oldPublicId !== result.public_id) {
        void cloudinary.uploader.destroy(oldPublicId).catch(() => {});
      }

      return {
        imageUrl: result.secure_url,
        publicId: result.public_id,
        fallback: false,
      };
    } catch {
      return {
        imageUrl: options.existingUrl ?? null,
        publicId: null,
        fallback: true,
        warning: 'Cloudinary upload unavailable; preserved existing or default image.',
      };
    }
  }

  async deleteEventImageByUrl(imageUrl?: string | null): Promise<void> {
    if (!this.isConfigured) return;
    const publicId = extractCloudinaryPublicId(imageUrl);
    if (!publicId) return;
    await cloudinary.uploader.destroy(publicId).catch(() => {});
  }
}
