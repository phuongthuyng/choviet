'use client';

import type { Page, Shop } from '@choviet/contracts';
import { Button, Card, Field, Notice, api, useSession, useSubmit } from '@choviet/ui';
import { useEffect, useState } from 'react';
import { canReviewShops } from './permissions';

export function ShopReview() {
  const { user } = useSession();
  const allowed = user !== null && canReviewShops(user);
  const [shops, setShops] = useState<Shop[] | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const { pending, error, submit } = useSubmit();

  async function loadPage(after: string | null) {
    const page = await api<Page<Shop>>(
      `/v1/admin/shops?status=pending${after ? `&cursor=${after}` : ''}`,
    );
    setShops((current) => (after && current ? [...current, ...page.items] : page.items));
    setCursor(page.nextCursor);
  }

  useEffect(() => {
    if (allowed) void submit(() => loadPage(null));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once per permission change
  }, [allowed]);

  if (!allowed) return <Notice tone="danger">Không tìm thấy nội dung này.</Notice>;

  const remove = (id: string) =>
    setShops((current) => current?.filter((shop) => shop.id !== id) ?? null);

  return (
    <div className="grid max-w-3xl gap-5">
      <h1 className="text-2xl font-bold">Duyệt Shop</h1>
      {error && <Notice tone="danger">{error.message}</Notice>}
      {!shops && !error && <p className="text-ink-soft">Đang tải…</p>}
      {shops?.length === 0 && !cursor && (
        <p className="text-ink-soft">Không còn Shop nào chờ duyệt.</p>
      )}
      {shops?.map((shop) => (
        <ShopReviewCard key={shop.id} shop={shop} onReviewed={() => remove(shop.id)} />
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

function ShopReviewCard({ shop, onReviewed }: { shop: Shop; onReviewed: () => void }) {
  const [rejecting, setRejecting] = useState(false);
  const { pending, error, submit } = useSubmit();

  return (
    <Card className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-semibold">{shop.name}</h2>
          <p className="text-xs text-ink-soft">{shop.slug}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="danger" disabled={pending} onClick={() => setRejecting(!rejecting)}>
            Từ chối
          </Button>
          <Button
            variant="accent"
            disabled={pending}
            onClick={() =>
              void submit(async () => {
                await api(`/v1/admin/shops/${shop.id}/approve`, 'POST');
                onReviewed();
              })
            }
          >
            Duyệt
          </Button>
        </div>
      </div>
      {error && !error.fields.reason && <Notice tone="danger">{error.message}</Notice>}
      {rejecting && (
        <form
          className="grid gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            const input = Object.fromEntries(new FormData(event.currentTarget));
            void submit(async () => {
              await api(`/v1/admin/shops/${shop.id}/reject`, 'POST', input);
              onReviewed();
            });
          }}
        >
          <Field
            label="Lý do từ chối"
            name="reason"
            required
            maxLength={500}
            hint="Chủ Shop sẽ đọc được lý do này"
            error={error?.fields.reason}
          />
          <Button type="submit" variant="danger" disabled={pending} className="justify-self-start">
            Xác nhận từ chối
          </Button>
        </form>
      )}
    </Card>
  );
}
