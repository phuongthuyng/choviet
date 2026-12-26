'use client';

import { Card, LoginForm, Logo } from '@choviet/ui';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const router = useRouter();
  return (
    <main className="grid min-h-dvh place-items-center px-4">
      <Card className="w-full max-w-md">
        <Logo className="mb-6 h-9" />
        <h1 className="mb-5 text-lg font-semibold">Đăng nhập Kênh Người Bán</h1>
        <LoginForm onSuccess={() => router.push('/')} />
      </Card>
    </main>
  );
}
