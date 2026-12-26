import { randomUUID } from 'node:crypto';
import type { ProductImage } from '@choviet/contracts';
import { Injectable } from '@nestjs/common';
import sharp from 'sharp';
import { AppError, FileStorage } from '../platform/index.js';

const formats = new Set(['jpeg', 'png', 'webp']);
const invalidImage = () => new AppError(400, 'IMAGE_INVALID', 'Ảnh phải là JPG, PNG hoặc WebP');

@Injectable()
export class ImageService {
  constructor(private readonly storage: FileStorage) {}

  // Re-encoding drops anything hidden in the file, including the location phones save in photos.
  async upload(shopId: string, file: Buffer): Promise<ProductImage> {
    const [full, thumbnail] = await this.encode(file);
    const key = `${shopId}/${randomUUID()}`;
    await Promise.all([
      this.storage.put(`${key}.webp`, full),
      this.storage.put(`${key}-sm.webp`, thumbnail),
    ]);
    return this.describe(key);
  }

  describe(key: string): ProductImage {
    return {
      key,
      url: this.storage.url(`${key}.webp`),
      thumbnailUrl: this.storage.url(`${key}-sm.webp`),
    };
  }

  async requireOwned(shopId: string, keys: string[]): Promise<void> {
    const pattern = new RegExp(`^${shopId}/[0-9a-f-]{36}$`);
    const valid = await Promise.all(
      keys.map((key) => pattern.test(key) && this.storage.exists(`${key}.webp`)),
    );
    if (valid.includes(false)) {
      throw new AppError(400, 'VALIDATION_FAILED', 'Thông tin chưa hợp lệ', {
        fields: { imageKeys: 'Có ảnh không còn dùng được, hãy tải lại' },
      });
    }
  }

  private async encode(file: Buffer): Promise<[Buffer, Buffer]> {
    try {
      const image = sharp(file, { limitInputPixels: 40_000_000 });
      if (!formats.has((await image.metadata()).format ?? '')) throw invalidImage();
      const resize = (size: number) =>
        image
          .clone()
          .rotate()
          .resize(size, size, { fit: 'inside', withoutEnlargement: true })
          .webp({ quality: 80 })
          .toBuffer();
      return await Promise.all([resize(1000), resize(400)]);
    } catch {
      throw invalidImage();
    }
  }
}
