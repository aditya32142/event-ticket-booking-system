import { describe, expect, it, vi } from 'vitest';
import { v2 as cloudinary } from 'cloudinary';
import {
  CloudinaryService,
  extractCloudinaryPublicId,
} from '../../src/services/cloudinaryService.js';

describe('CloudinaryService', () => {
  const validDataUrl =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

  it('extracts public_id only for Eventix Cloudinary URLs', () => {
    expect(
      extractCloudinaryPublicId(
        'https://res.cloudinary.com/demo/image/upload/v1700000000/eventix/events/abc123.webp',
      ),
    ).toBe('eventix/events/abc123');
    expect(extractCloudinaryPublicId('https://example.com/other.jpg')).toBeNull();
  });

  it('rejects unsupported MIME types', async () => {
    const service = new CloudinaryService();
    await expect(service.uploadEventImage('data:text/plain;base64,SGVsbG8=')).rejects.toThrow(
      /valid PNG, JPEG, WebP, or AVIF/i,
    );
  });

  it('preserves existingUrl without storing base64 when Cloudinary is unconfigured', async () => {
    const service = new CloudinaryService();
    const res = await service.uploadEventImage(validDataUrl, {
      existingUrl: 'https://example.com/existing.jpg',
    });
    expect(res).toEqual({
      imageUrl: 'https://example.com/existing.jpg',
      publicId: null,
      fallback: true,
      warning: expect.stringMatching(/not configured/i),
    });
  });

  it('uploads to Cloudinary, cleans up old asset, and falls back gracefully on failure', async () => {
    const uploadSpy = vi
      .spyOn(cloudinary.uploader, 'upload')
      .mockResolvedValueOnce({
        secure_url: 'https://res.cloudinary.com/tuwxkg3l/image/upload/v1/eventix/events/new1.webp',
        public_id: 'eventix/events/new1',
      } as never)
      .mockRejectedValueOnce(new Error('Rate limit exceeded'));
    const destroySpy = vi.spyOn(cloudinary.uploader, 'destroy').mockResolvedValue({});

    const service = new CloudinaryService({
      cloudName: 'tuwxkg3l',
      apiKey: 'key',
      apiSecret: 'secret',
    });

    const ok = await service.uploadEventImage(validDataUrl, {
      existingUrl:
        'https://res.cloudinary.com/tuwxkg3l/image/upload/v1/eventix/events/old1.jpg',
    });
    expect(ok).toEqual({
      imageUrl: 'https://res.cloudinary.com/tuwxkg3l/image/upload/v1/eventix/events/new1.webp',
      publicId: 'eventix/events/new1',
      fallback: false,
    });
    expect(destroySpy).toHaveBeenCalledWith('eventix/events/old1');

    const fallback = await service.uploadEventImage(validDataUrl, {
      existingUrl: 'https://example.com/keep.jpg',
    });
    expect(fallback).toEqual({
      imageUrl: 'https://example.com/keep.jpg',
      publicId: null,
      fallback: true,
      warning: expect.stringMatching(/unavailable/i),
    });

    await service.deleteEventImageByUrl(
      'https://res.cloudinary.com/tuwxkg3l/image/upload/v1/eventix/events/new1.webp',
    );
    expect(destroySpy).toHaveBeenCalledWith('eventix/events/new1');

    uploadSpy.mockRestore();
    destroySpy.mockRestore();
  });
});
