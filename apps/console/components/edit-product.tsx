'use client';

import {
  MAX_VARIANTS,
  type NewSkuInput,
  type SellerProduct,
  type SellerSku,
  type UpdateSkuInput,
} from '@choviet/contracts';
import { Badge, Button, Card, Field, Notice, api, useSubmit } from '@choviet/ui';
import { useEffect, useState } from 'react';
import { type ContentDraft, ProductContentFields, toContentInput } from './product-content-fields';
import { productStatusLabels } from './product-status';

interface EditorProps {
  path: string;
  product: SellerProduct;
  onSaved: (product: SellerProduct) => void;
}

export function EditProduct({ shopId, id }: { shopId: string; id: string }) {
  const [product, setProduct] = useState<SellerProduct | null>(null);
  const { error, submit } = useSubmit();
  const path = `/v1/shops/${shopId}/products/${id}`;

  useEffect(() => {
    void submit(async () => setProduct(await api<SellerProduct>(path)));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- submit is recreated on every render
  }, [path]);

  if (error) return <Notice tone="danger">{error.message}</Notice>;
  if (!product) return <p className="text-ink-soft">Đang tải…</p>;
  const status = productStatusLabels[product.status];

  return (
    <div className="grid max-w-3xl gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">Sửa sản phẩm</h1>
        <Badge tone={status.tone}>{status.label}</Badge>
      </div>
      {product.reviewNote && (
        <Notice tone="danger">
          Lý do bị từ chối: {product.reviewNote}. Sửa rồi lưu để gửi lại.
        </Notice>
      )}
      <ContentEditor shopId={shopId} path={path} product={product} onSaved={setProduct} />
      <Card className="grid gap-5">
        <div>
          <h2 className="font-semibold">Giá và tồn kho</h2>
          <p className="text-xs text-ink-soft">Có hiệu lực ngay, không cần duyệt lại.</p>
        </div>
        {product.skus.map((sku) => (
          <SkuEditor key={sku.id} path={path} sku={sku} onSaved={setProduct} />
        ))}
      </Card>
      {product.optionNames.length > 0 && product.skus.length < MAX_VARIANTS && (
        <AddSku path={path} product={product} onSaved={setProduct} />
      )}
    </div>
  );
}

function ContentEditor({ shopId, path, product, onSaved }: EditorProps & { shopId: string }) {
  const [draft, setDraft] = useState<ContentDraft>({
    name: product.name,
    categoryId: product.categoryId,
    description: product.description,
    images: product.images,
  });
  const [saved, setSaved] = useState(false);
  const { pending, error, submit } = useSubmit();

  return (
    <Card>
      <form
        className="grid gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          setSaved(false);
          void submit(async () => {
            onSaved(await api<SellerProduct>(path, 'PUT', toContentInput(draft)));
            setSaved(true);
          });
        }}
      >
        <h2 className="font-semibold">Ảnh và thông tin cơ bản</h2>
        <ProductContentFields
          shopId={shopId}
          draft={draft}
          errors={error?.fields ?? {}}
          onChange={setDraft}
        />
        {error && <Notice tone="danger">{error.message}</Notice>}
        {saved && <Notice tone="success">Đã lưu và gửi duyệt.</Notice>}
        <Button type="submit" variant="accent" disabled={pending} className="justify-self-start">
          {pending ? 'Đang lưu…' : 'Lưu và gửi duyệt lại'}
        </Button>
      </form>
    </Card>
  );
}

function SkuEditor({ path, sku, onSaved }: Omit<EditorProps, 'product'> & { sku: SellerSku }) {
  const [saved, setSaved] = useState(false);
  const { pending, error, submit } = useSubmit();

  function save(form: FormData) {
    const onHand = Number(form.get('onHand'));
    const input: UpdateSkuInput = {
      priceAmount: Number(form.get('priceAmount')),
      isActive: form.get('isActive') === 'on',
      ...(onHand !== sku.onHand && { stock: { expectedOnHand: sku.onHand, onHand } }),
    };
    setSaved(false);
    void submit(async () => {
      try {
        onSaved(await api<SellerProduct>(`${path}/skus/${sku.id}`, 'PUT', input));
        setSaved(true);
      } catch (caught) {
        // Show the current stock, so the seller decides again from the real number.
        onSaved(await api<SellerProduct>(path));
        throw caught;
      }
    });
  }

  return (
    <form
      className="grid items-start gap-3 border-t border-line pt-4 sm:grid-cols-2"
      onSubmit={(event) => {
        event.preventDefault();
        save(new FormData(event.currentTarget));
      }}
    >
      {sku.optionValues.length > 0 && (
        <p className="font-semibold sm:col-span-2">{sku.optionValues.join(', ')}</p>
      )}
      <Field
        label="Giá bán (đồng)"
        name="priceAmount"
        type="number"
        min={1000}
        max={1_000_000_000}
        required
        defaultValue={sku.priceAmount}
        error={error?.fields.priceAmount}
      />
      <Field
        key={sku.onHand}
        label="Tồn kho"
        name="onHand"
        type="number"
        min={0}
        max={1_000_000}
        required
        defaultValue={sku.onHand}
        hint={sku.reserved > 0 ? `Đang giữ cho khách: ${sku.reserved}` : undefined}
        error={error?.fields['stock.onHand']}
      />
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          name="isActive"
          defaultChecked={sku.isActive}
          className="size-4 accent-brand"
        />
        Đang bán
      </label>
      <Button
        type="submit"
        variant="outline"
        disabled={pending}
        aria-label={`Lưu ${sku.optionValues.join(', ') || 'giá và tồn kho'}`}
        className="justify-self-start"
      >
        {pending ? 'Đang lưu…' : 'Lưu'}
      </Button>
      {error && (
        <div className="sm:col-span-2">
          <Notice tone="danger">{error.message}</Notice>
        </div>
      )}
      {saved && (
        <p role="status" className="text-sm text-success sm:col-span-2">
          Đã lưu.
        </p>
      )}
    </form>
  );
}

function AddSku({ path, product, onSaved }: EditorProps) {
  const { pending, error, submit } = useSubmit();
  return (
    <Card>
      <form
        className="grid gap-3 sm:grid-cols-2"
        onSubmit={(event) => {
          event.preventDefault();
          const element = event.currentTarget;
          const form = new FormData(element);
          const input: NewSkuInput = {
            optionValues: form.getAll('optionValue').map(String),
            priceAmount: Number(form.get('priceAmount')),
            onHand: Number(form.get('onHand')),
          };
          void submit(async () => {
            onSaved(await api<SellerProduct>(`${path}/skus`, 'POST', input));
            element.reset();
          });
        }}
      >
        <div className="sm:col-span-2">
          <h2 className="font-semibold">Thêm phân loại</h2>
          <p className="text-xs text-ink-soft">Sản phẩm sẽ được duyệt lại.</p>
        </div>
        {product.optionNames.map((name, index) => (
          <Field
            key={name}
            label={name}
            name="optionValue"
            maxLength={30}
            required
            error={error?.fields[`optionValues.${index}`]}
          />
        ))}
        <Field
          label="Giá bán (đồng)"
          name="priceAmount"
          type="number"
          min={1000}
          max={1_000_000_000}
          required
          error={error?.fields.priceAmount}
        />
        <Field
          label="Tồn kho"
          name="onHand"
          type="number"
          min={0}
          max={1_000_000}
          required
          error={error?.fields.onHand}
        />
        {error && (
          <div className="sm:col-span-2">
            <Notice tone="danger">{error.message}</Notice>
          </div>
        )}
        <Button
          type="submit"
          variant="outline"
          disabled={pending}
          className="self-end justify-self-start"
        >
          {pending ? 'Đang thêm…' : 'Thêm và gửi duyệt lại'}
        </Button>
      </form>
    </Card>
  );
}
