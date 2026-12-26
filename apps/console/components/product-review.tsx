'use client';

import type { Page, ReviewProduct } from '@choviet/contracts';
import { Button, Card, Notice, api, formatMoney, useSession, useSubmit } from '@choviet/ui';
import { useEffect, useState } from 'react';
import { canReview } from './permissions';
import { RejectForm } from './reject-form';

export function ProductReview() {
  const { user } = useSession();
  const allowed = user !== null && canReview(user);
  const [products, setProducts] = useState<ReviewProduct[] | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const { pending, error, submit } = useSubmit();

  async function loadPage(after: string | null) {
    const page = await api<Page<ReviewProduct>>(
      `/v1/admin/products${after ? `?cursor=${after}` : ''}`,
    );
    setProducts((current) => (after && current ? [...current, ...page.items] : page.items));
    setCursor(page.nextCursor);
  }

  useEffect(() => {
    if (allowed) void submit(() => loadPage(null));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once per permission change
  }, [allowed]);

  if (!allowed) return <Notice tone="danger">Không tìm thấy nội dung này.</Notice>;

  const remove = (id: string) =>
    setProducts((current) => current?.filter((product) => product.id !== id) ?? null);

  return (
    <div className="grid max-w-3xl gap-5">
      <h1 className="text-2xl font-bold">Duyệt sản phẩm</h1>
      {error && <Notice tone="danger">{error.message}</Notice>}
      {!products && !error && <p className="text-ink-soft">Đang tải…</p>}
      {products?.length === 0 && !cursor && (
        <p className="text-ink-soft">Không còn sản phẩm nào chờ duyệt.</p>
      )}
      {products?.map((product) => (
        <ReviewCard key={product.id} product={product} onReviewed={() => remove(product.id)} />
      ))}
      {cursor && (
        <Button
          variant="outline"
          disabled={pending}
          onClick={() => void submit(() => loadPage(cursor))}
        >
          Xem thêm
        </Button>
      )}
    </div>
  );
}

function ReviewCard({ product, onReviewed }: { product: ReviewProduct; onReviewed: () => void }) {
  const [rejecting, setRejecting] = useState(false);
  const { pending, error, submit } = useSubmit();
  const { id, version } = product;

  const decide = (action: 'approve' | 'reject', reason?: string) =>
    void submit(async () => {
      await api(`/v1/admin/products/${id}/${action}`, 'POST', { version, reason });
      onReviewed();
    });

  return (
    <Card className="grid gap-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-semibold">{product.name}</h2>
          <p className="text-xs text-ink-soft">
            {product.shopName} · {product.categoryName}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="danger" disabled={pending} onClick={() => setRejecting(!rejecting)}>
            Từ chối
          </Button>
          <Button variant="accent" disabled={pending} onClick={() => decide('approve')}>
            Duyệt
          </Button>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {product.images.map((image, index) => (
          <a key={image.key} href={image.url} target="_blank" rel="noreferrer">
            <img
              src={image.thumbnailUrl}
              alt={`Ảnh ${index + 1} của ${product.name}`}
              className="size-24 rounded-lg object-cover"
            />
          </a>
        ))}
      </div>
      <p className="text-sm whitespace-pre-line">{product.description}</p>
      <ul className="grid gap-1 text-sm">
        {product.skus.map((sku) => (
          <li key={sku.id} className="flex justify-between gap-4">
            <span>{sku.optionValues.join(', ') || 'Một loại'}</span>
            <span className="font-semibold">{formatMoney(sku.priceAmount)}</span>
          </li>
        ))}
      </ul>
      {error && !error.fields.reason && <Notice tone="danger">{error.message}</Notice>}
      {rejecting && (
        <RejectForm
          hint="Người bán sẽ đọc được lý do này"
          pending={pending}
          error={error}
          onReject={(reason) => decide('reject', reason)}
        />
      )}
    </Card>
  );
}
