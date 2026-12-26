'use client';

import {
  type Category,
  MAX_IMAGE_BYTES,
  MAX_PRODUCT_IMAGES,
  type ProductContentInput,
  type ProductImage,
} from '@choviet/contracts';
import { Field, Notice, Select, TextArea, api, useSubmit } from '@choviet/ui';
import { useEffect, useState } from 'react';

export interface ContentDraft {
  name: string;
  categoryId: string;
  description: string;
  images: ProductImage[];
}

export function toContentInput({ images, ...content }: ContentDraft): ProductContentInput {
  return { ...content, imageKeys: images.map((image) => image.key) };
}

interface Props {
  shopId: string;
  draft: ContentDraft;
  errors: Record<string, string>;
  onChange: (change: (draft: ContentDraft) => ContentDraft) => void;
}

export function ProductContentFields({ shopId, draft, errors, onChange }: Props) {
  const [categories, setCategories] = useState<Category[]>([]);
  const load = useSubmit();
  const upload = useSubmit();
  const [tooLarge, setTooLarge] = useState(false);

  useEffect(() => {
    void load.submit(async () => setCategories(await api<Category[]>('/v1/categories')));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once
  }, []);

  function addImages(files: File[]) {
    const accepted = files.filter((file) => file.size <= MAX_IMAGE_BYTES);
    setTooLarge(accepted.length < files.length);
    void upload.submit(async () => {
      for (const file of accepted.slice(0, MAX_PRODUCT_IMAGES - draft.images.length)) {
        const form = new FormData();
        form.set('file', file);
        const image = await api<ProductImage>(`/v1/shops/${shopId}/images`, 'POST', form);
        onChange((current) => ({ ...current, images: [...current.images, image] }));
      }
    });
  }

  const removeImage = (key: string) =>
    onChange((current) => ({
      ...current,
      images: current.images.filter((image) => image.key !== key),
    }));

  return (
    <div className="grid gap-4">
      {load.error && <Notice tone="danger">{load.error.message}</Notice>}
      <div>
        <p className="mb-2 text-xs font-semibold text-ink-soft">
          Ảnh sản phẩm ({draft.images.length}/{MAX_PRODUCT_IMAGES})
        </p>
        <div className="flex flex-wrap gap-3">
          {draft.images.map((image, index) => (
            <div key={image.key} className="relative">
              <img
                src={image.thumbnailUrl}
                alt={index === 0 ? 'Ảnh bìa' : `Ảnh ${index + 1}`}
                className="size-20 rounded-lg object-cover"
              />
              <button
                type="button"
                aria-label={`Xoá ảnh ${index + 1}`}
                onClick={() => removeImage(image.key)}
                className="absolute -top-2 -right-2 size-6 rounded-full bg-ink text-xs text-white"
              >
                ✕
              </button>
            </div>
          ))}
          {draft.images.length < MAX_PRODUCT_IMAGES && (
            <label className="grid size-20 cursor-pointer place-items-center rounded-lg border border-dashed border-line text-center text-xs text-ink-soft focus-within:border-brand">
              {upload.pending ? 'Đang tải…' : 'Thêm ảnh'}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                disabled={upload.pending}
                className="sr-only"
                onChange={(event) => {
                  addImages([...(event.target.files ?? [])]);
                  event.target.value = '';
                }}
              />
            </label>
          )}
        </div>
        <p
          className={`mt-2 text-xs ${errors.imageKeys || upload.error || tooLarge ? 'text-danger' : 'text-ink-soft'}`}
        >
          {upload.error?.message ??
            (tooLarge ? 'Có ảnh vượt quá 5 MB nên chưa được tải lên' : undefined) ??
            errors.imageKeys ??
            'JPG, PNG hoặc WebP, tối đa 5 MB mỗi ảnh. Ảnh đầu tiên là ảnh bìa.'}
        </p>
      </div>
      <Field
        label="Tên sản phẩm"
        value={draft.name}
        maxLength={120}
        required
        hint={`${draft.name.length}/120 ký tự`}
        error={errors.name}
        onChange={({ target }) => onChange((current) => ({ ...current, name: target.value }))}
      />
      <Select
        label="Ngành hàng"
        value={draft.categoryId}
        required
        error={errors.categoryId}
        onChange={({ target }) => onChange((current) => ({ ...current, categoryId: target.value }))}
      >
        <option value="">Chọn ngành hàng</option>
        {categories.map((category) => (
          <optgroup key={category.id} label={category.name}>
            {category.children.map((child) => (
              <option key={child.id} value={child.id}>
                {child.name}
              </option>
            ))}
          </optgroup>
        ))}
      </Select>
      <TextArea
        label="Mô tả"
        value={draft.description}
        rows={6}
        maxLength={5000}
        required
        error={errors.description}
        onChange={({ target }) =>
          onChange((current) => ({ ...current, description: target.value }))
        }
      />
    </div>
  );
}
