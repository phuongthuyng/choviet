'use client';

import { Button, Logo, api, useSession, useSubmit } from '@choviet/ui';
import Link from 'next/link';
import { type ReactNode, Suspense } from 'react';

export function Header({ search }: { search: ReactNode }) {
  const { status, user, setUser } = useSession();
  const { pending, submit } = useSubmit();

  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4">
        <Link href="/" aria-label="Trang chủ Chợ Việt">
          <Logo className="h-9" />
        </Link>
        <Suspense>{search}</Suspense>
        <nav
          aria-label="Tài khoản"
          className="flex min-h-10 items-center gap-4 text-sm font-semibold"
        >
          {status === 'ready' && !user && (
            <>
              <Link href="/dang-ky">Tạo tài khoản</Link>
              <Link href="/dang-nhap" className="text-brand">
                Đăng nhập
              </Link>
            </>
          )}
          {user && (
            <>
              <Link href="/tai-khoan/thiet-bi">{user.fullName}</Link>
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
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
