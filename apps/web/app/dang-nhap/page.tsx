'use client';

import { LoginForm } from '@choviet/ui';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AuthLayout } from '@/components/auth-layout';

export default function LoginPage() {
  const router = useRouter();
  return (
    <AuthLayout title="Đăng nhập">
      <LoginForm onSuccess={() => router.push('/')} />
      <p className="mt-5 text-sm">
        Chưa có tài khoản?{' '}
        <Link href="/dang-ky" className="font-semibold text-brand">
          Tạo tài khoản
        </Link>
      </p>
    </AuthLayout>
  );
}
