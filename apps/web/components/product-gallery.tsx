'use client';

import type { ProductImage } from '@choviet/contracts';
import { useState } from 'react';

export function ProductGallery({ images, name }: { images: ProductImage[]; name: string }) {
  const [selected, setSelected] = useState(0);
  return (
    <div className="grid content-start gap-3">
      <img
        src={images[selected]?.url}
        alt={name}
        className="aspect-square w-full rounded-lg bg-canvas object-contain"
      />
      {images.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {images.map((image, index) => (
            <button
              key={image.key}
              type="button"
              aria-label={`Xem ảnh ${index + 1}`}
              aria-pressed={index === selected}
              onClick={() => setSelected(index)}
              className="size-16 overflow-hidden rounded-lg border-2 border-transparent aria-pressed:border-brand"
            >
              <img src={image.thumbnailUrl} alt="" className="size-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
