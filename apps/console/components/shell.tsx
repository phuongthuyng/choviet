'use client';

import { Button, Logo, Notice, api, useSession, useSubmit } from '@choviet/ui';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { type ReactNode, useEffect } from 'react';
import { canReview } from './permissions';

export function Shell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { status, user, setUser } = useSession();
  const { pending, submit } = useSubmit();
  const signedOut = status === 'ready' && !user;

  useEffect(() => {
    if (signedOut) router.replace('/dang-nhap');
  }, [signedOut, router]);

  if (status === 'error') {
    return (
      <main className="p-6">
        <Notice tone="danger">Không tải được tài khoản, vui lòng tải lại trang.</Notice>
      </main>
    );
  }
  if (!user) return <main className="p-6 text-ink-soft">Đang tải…</main>;

  const links = [
    { href: '/', label: 'Shop của tôi' },
    ...(canReview(user)
      ? [
          { href: '/quan-tri/shop', label: 'Duyệt Shop' },
          { href: '/quan-tri/san-pham', label: 'Duyệt sản phẩm' },
        ]
      : []),
  ];

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[240px_1fr]">
      <aside className="bg-surface p-5">
        <Logo className="h-9" />
        <nav aria-label="Quản lý" className="mt-6 flex gap-1 md:grid">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={pathname === link.href ? 'page' : undefined}
              className="rounded-lg px-3 py-2.5 text-sm text-ink-soft aria-[current=page]:bg-accent-soft aria-[current=page]:font-semibold aria-[current=page]:text-accent"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </aside>
      <div>
        <header className="flex items-center justify-end gap-4 border-b border-line bg-surface px-6 py-3">
          <span className="text-sm font-semibold">{user.fullName}</span>
          <Button
            variant="outline"
            disabled={pending}
            onClick={() =>
              void submit(async () => {
                await api('/v1/auth/logout', 'POST');
                setUser(null);
              })
            }
          >
            Đăng xuất
          </Button>
        </header>
        <main className="p-6">{children}</main>
      </div>
    </div>
  );
}
