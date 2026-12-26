'use client';

import type { Page, ProductStatus, SellerProduct } from '@choviet/contracts';
import { Badge, Button, Card, Notice, api, formatMoney, useSubmit } from '@choviet/ui';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { productStatusLabels } from './product-status';

const LOW_STOCK = 10;

const tabs: [ProductStatus | '', string][] = [
  ['', 'Tất cả'],
  ...Object.entries(productStatusLabels).map(
    ([status, { label }]) => [status as ProductStatus, label] as [ProductStatus, string],
  ),
];

export function ProductList({ shopId }: { shopId: string }) {
  const [status, setStatus] = useState<ProductStatus | ''>('');
  return (
    <div className="grid max-w-5xl gap-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">Sản phẩm</h1>
        <Link
          href={`/shop/${shopId}/san-pham/moi`}
          className="rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-white hover:bg-accent-strong"
        >
          Thêm sản phẩm
        </Link>
      </div>
      <div className="flex flex-wrap gap-5">
        {tabs.map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={status === value}
            onClick={() => setStatus(value)}
            className="border-b-2 border-transparent pb-2 text-sm text-ink-soft aria-pressed:border-accent aria-pressed:font-semibold aria-pressed:text-accent"
          >
            {label}
          </button>
        ))}
      </div>
      <ProductTable key={status} shopId={shopId} status={status} />
    </div>
  );
}

function ProductTable({ shopId, status }: { shopId: string; status: ProductStatus | '' }) {
  const [products, setProducts] = useState<SellerProduct[] | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const { pending, error, submit } = useSubmit();

  async function loadPage(after: string | null) {
    const query = new URLSearchParams();
    if (status) query.set('status', status);
    if (after) query.set('cursor', after);
    const page = await api<Page<SellerProduct>>(`/v1/shops/${shopId}/products?${query}`);
    setProducts((current) => (after && current ? [...current, ...page.items] : page.items));
    setCursor(page.nextCursor);
  }

  useEffect(() => {
    void submit(() => loadPage(null));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- remounted for every tab
  }, []);

  function toggle(product: SellerProduct) {
    const action = product.status === 'active' ? 'hide' : 'show';
    void submit(async () => {
      const updated = await api<SellerProduct>(
        `/v1/shops/${shopId}/products/${product.id}/${action}`,
        'POST',
      );
      setProducts(
        (current) => current?.map((item) => (item.id === updated.id ? updated : item)) ?? null,
      );
    });
  }

  return (
    <>
      {error && <Notice tone="danger">{error.message}</Notice>}
      {!products && !error && <p className="text-ink-soft">Đang tải…</p>}
      {products?.length === 0 && <p className="text-ink-soft">Chưa có sản phẩm nào ở mục này.</p>}
      {products && products.length > 0 && (
        <Card className="overflow-x-auto p-0">
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-ink-soft">
              <tr className="border-b border-line">
                <th className="px-4 py-3">Sản phẩm</th>
                <th className="px-4 py-3">Giá từ</th>
                <th className="px-4 py-3">Tồn kho</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => {
                const selling = product.skus.filter((sku) => sku.isActive);
                const stock = selling.reduce((sum, sku) => sum + sku.onHand - sku.reserved, 0);
                return (
                  <tr key={product.id} className="border-b border-line last:border-0">
                    <td className="px-4 py-3">
                      <div className="flex min-w-64 items-center gap-3">
                        <img
                          src={product.images[0]?.thumbnailUrl}
                          alt=""
                          className="size-12 rounded-lg object-cover"
                        />
                        <div>
                          <p className="font-semibold">{product.name}</p>
                          <p className="text-xs text-ink-soft">{selling.length} phân loại</p>
                          {product.reviewNote && (
                            <p className="text-xs text-danger">Lý do: {product.reviewNote}</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-semibold">
                      {formatMoney(Math.min(...selling.map((sku) => sku.priceAmount)))}
                    </td>
                    <td className="px-4 py-3">
                      {stock}
                      {stock < LOW_STOCK && (
                        <p className="text-xs text-danger">{stock ? 'Sắp hết hàng' : 'Hết hàng'}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <Badge tone={productStatusLabels[product.status].tone}>
                        {productStatusLabels[product.status].label}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-4 font-semibold whitespace-nowrap text-accent">
                        <Link href={`/shop/${shopId}/san-pham/${product.id}`}>Sửa</Link>
                        {(product.status === 'active' || product.status === 'hidden') && (
                          <button type="button" disabled={pending} onClick={() => toggle(product)}>
                            {product.status === 'active' ? 'Ẩn' : 'Hiện'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}
      {cursor && (
        <Button
          variant="outline"
          disabled={pending}
          onClick={() => void submit(() => loadPage(cursor))}
          className="justify-self-start"
        >
          Xem thêm
        </Button>
      )}
    </>
  );
}
