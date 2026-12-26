'use client';

import { Button } from '@choviet/ui';

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="mx-auto grid max-w-6xl justify-items-center gap-3 px-4 py-20 text-center">
      <h1 className="text-xl font-bold">Trang chưa tải được</h1>
      <p className="text-ink-soft">Máy chủ đang bận, vui lòng thử lại sau ít phút.</p>
      <Button onClick={reset}>Thử lại</Button>
    </div>
  );
}
