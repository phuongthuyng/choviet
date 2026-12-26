import { Card } from '@choviet/ui';
import type { ReactNode } from 'react';

export function AuthLayout({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 md:grid-cols-[1fr_400px]">
      <div className="hidden md:block">
        <p className="text-3xl font-bold">Mua của Shop Việt, an tâm hơn</p>
        <p className="mt-3 text-ink-soft">Hàng Mall chính hãng, đổi trả trong 15 ngày.</p>
      </div>
      <Card>
        <h1 className="mb-5 text-lg font-semibold">{title}</h1>
        {children}
      </Card>
    </div>
  );
}
