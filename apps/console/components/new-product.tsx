'use client';

import { MAX_OPTIONS, MAX_VARIANTS, type SellerProduct } from '@choviet/contracts';
import { Button, Card, Field, Notice, api, useSubmit } from '@choviet/ui';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { type ContentDraft, ProductContentFields, toContentInput } from './product-content-fields';

interface SkuDraft {
  id: number;
  values: string[];
  price: string;
  stock: string;
}

const emptySku = (id: number): SkuDraft => ({ id, values: ['', ''], price: '', stock: '' });

export function NewProduct({ shopId }: { shopId: string }) {
  const router = useRouter();
  const { pending, error, submit } = useSubmit();
  const [content, setContent] = useState<ContentDraft>({
    name: '',
    categoryId: '',
    description: '',
    images: [],
  });
  const [optionNames, setOptionNames] = useState<string[]>([]);
  const [skus, setSkus] = useState([emptySku(0)]);
  const fields = error?.fields ?? {};

  const editSku = (id: number, change: Partial<SkuDraft>) =>
    setSkus((current) => current.map((sku) => (sku.id === id ? { ...sku, ...change } : sku)));

  function removeOption() {
    setOptionNames(optionNames.slice(0, -1));
    if (optionNames.length === 1) setSkus(skus.slice(0, 1));
  }

  function save() {
    void submit(async () => {
      await api<SellerProduct>(`/v1/shops/${shopId}/products`, 'POST', {
        ...toContentInput(content),
        optionNames,
        skus: skus.map((sku) => ({
          optionValues: sku.values.slice(0, optionNames.length),
          priceAmount: Number(sku.price),
          onHand: Number(sku.stock),
        })),
      });
      router.push(`/shop/${shopId}/san-pham`);
    });
  }

  return (
    <form
      className="grid max-w-3xl gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      <h1 className="text-2xl font-bold">Thêm sản phẩm</h1>
      <Card>
        <h2 className="mb-4 font-semibold">Ảnh và thông tin cơ bản</h2>
        <ProductContentFields
          shopId={shopId}
          draft={content}
          errors={fields}
          onChange={setContent}
        />
      </Card>
      <Card className="grid gap-4">
        <h2 className="font-semibold">Phân loại, giá và tồn kho</h2>
        {optionNames.map((name, index) => (
          <Field
            key={index}
            label={`Nhóm phân loại ${index + 1}`}
            placeholder={index === 0 ? 'Ví dụ: Màu' : 'Ví dụ: Cỡ'}
            value={name}
            maxLength={30}
            required
            error={fields[`optionNames.${index}`] ?? (index === 1 ? fields.optionNames : undefined)}
            onChange={({ target }) => setOptionNames(optionNames.with(index, target.value))}
          />
        ))}
        <div className="flex flex-wrap gap-3">
          {optionNames.length < MAX_OPTIONS && (
            <Button variant="outline" onClick={() => setOptionNames([...optionNames, ''])}>
              Thêm nhóm phân loại
            </Button>
          )}
          {optionNames.length > 0 && (
            <Button variant="danger" onClick={removeOption}>
              Bỏ nhóm phân loại {optionNames.length}
            </Button>
          )}
        </div>
        {skus.map((sku, index) => (
          <div key={sku.id} className="grid gap-3 border-t border-line pt-4 sm:grid-cols-2">
            {optionNames.map((name, position) => (
              <Field
                key={position}
                label={name || `Phân loại ${position + 1}`}
                value={sku.values[position]}
                maxLength={30}
                required
                error={
                  fields[`skus.${index}.optionValues.${position}`] ??
                  (position === 0 ? fields[`skus.${index}.optionValues`] : undefined)
                }
                onChange={({ target }) =>
                  editSku(sku.id, { values: sku.values.with(position, target.value) })
                }
              />
            ))}
            <Field
              label="Giá bán (đồng)"
              type="number"
              min={1000}
              max={1_000_000_000}
              required
              value={sku.price}
              error={fields[`skus.${index}.priceAmount`]}
              onChange={({ target }) => editSku(sku.id, { price: target.value })}
            />
            <Field
              label="Tồn kho"
              type="number"
              min={0}
              max={1_000_000}
              required
              value={sku.stock}
              error={fields[`skus.${index}.onHand`]}
              onChange={({ target }) => editSku(sku.id, { stock: target.value })}
            />
            {skus.length > 1 && (
              <button
                type="button"
                onClick={() => setSkus(skus.filter((other) => other.id !== sku.id))}
                className="justify-self-start text-sm font-semibold text-danger"
              >
                Xoá phân loại này
              </button>
            )}
          </div>
        ))}
        {optionNames.length > 0 && skus.length < MAX_VARIANTS && (
          <Button
            variant="outline"
            className="justify-self-start"
            onClick={() => setSkus([...skus, emptySku(Math.max(...skus.map((s) => s.id)) + 1)])}
          >
            Thêm phân loại
          </Button>
        )}
      </Card>
      {error && <Notice tone="danger">{error.message}</Notice>}
      <Button type="submit" variant="accent" disabled={pending} className="justify-self-start">
        {pending ? 'Đang gửi…' : 'Gửi duyệt'}
      </Button>
    </form>
  );
}
