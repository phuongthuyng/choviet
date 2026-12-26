'use client';

import type { MyShop, ShopStatus } from '@choviet/contracts';
import { Badge, Button, Card, Field, Notice, type Tone, api, useSubmit } from '@choviet/ui';
import Link from 'next/link';
import { useEffect, useState } from 'react';

const statuses: Record<ShopStatus, { label: string; tone: Tone }> = {
  pending: { label: 'Chờ duyệt', tone: 'warning' },
  active: { label: 'Đang bán', tone: 'success' },
  rejected: { label: 'Bị từ chối', tone: 'danger' },
  locked: { label: 'Bị khoá', tone: 'danger' },
};

export function MyShops() {
  const [shops, setShops] = useState<MyShop[] | null>(null);
  const load = useSubmit();
  const open = useSubmit();

  useEffect(() => {
    void load.submit(async () => setShops(await api<MyShop[]>('/v1/shops/mine')));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once
  }, []);

  return (
    <div className="grid max-w-3xl gap-5">
      <h1 className="text-2xl font-bold">Shop của tôi</h1>
      {load.error && <Notice tone="danger">{load.error.message}</Notice>}
      {!shops && !load.error && <p className="text-ink-soft">Đang tải…</p>}
      {shops?.length === 0 && (
        <p className="text-ink-soft">Bạn chưa có Shop nào. Mở Shop đầu tiên bên dưới.</p>
      )}
      {shops && shops.length > 0 && (
        <Card>
          <ul className="grid gap-4">
            {shops.map((shop) => (
              <li key={shop.id} className="flex items-center justify-between gap-4">
                <div>
                  <p className="font-semibold">{shop.name}</p>
                  <p className="text-xs text-ink-soft">
                    {shop.role === 'owner' ? 'Chủ Shop' : 'Nhân viên'}
                  </p>
                  {shop.reviewNote && (
                    <p className="mt-1 text-sm text-danger">Lý do: {shop.reviewNote}</p>
                  )}
                </div>
                <div className="flex items-center gap-4">
                  {shop.role === 'owner' && shop.status === 'active' && (
                    <Link
                      href={`/shop/${shop.id}/san-pham`}
                      className="text-sm font-semibold text-accent"
                    >
                      Quản lý sản phẩm
                    </Link>
                  )}
                  <Badge tone={statuses[shop.status].tone}>{statuses[shop.status].label}</Badge>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {shops && (
        <Card>
          <h2 className="mb-4 font-semibold">Mở Shop mới</h2>
          <form
            className="grid gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              const form = event.currentTarget;
              const input = Object.fromEntries(new FormData(form));
              void open.submit(async () => {
                const shop = await api<MyShop>('/v1/shops', 'POST', input);
                setShops([...shops, shop]);
                form.reset();
              });
            }}
          >
            {open.error && !open.error.fields.name && (
              <Notice tone="danger">{open.error.message}</Notice>
            )}
            <Field
              label="Tên Shop"
              name="name"
              required
              maxLength={60}
              hint="Nhân viên sàn sẽ duyệt trước khi Shop được bán"
              error={open.error?.fields.name}
            />
            <Button type="submit" disabled={open.pending} className="justify-self-start">
              {open.pending ? 'Đang gửi…' : 'Gửi duyệt'}
            </Button>
          </form>
        </Card>
      )}
    </div>
  );
}
