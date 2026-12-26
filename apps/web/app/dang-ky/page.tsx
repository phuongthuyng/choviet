'use client';

import type { User } from '@choviet/contracts';
import { Button, Field, Notice, api, useSession, useSubmit } from '@choviet/ui';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AuthLayout } from '@/components/auth-layout';

export default function RegisterPage() {
  const router = useRouter();
  const { setUser } = useSession();
  const { pending, error, submit } = useSubmit();

  return (
    <AuthLayout title="Tạo tài khoản">
      <form
        className="grid gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          const input = Object.fromEntries(new FormData(event.currentTarget));
          void submit(async () => {
            setUser(await api<User>('/v1/auth/register', 'POST', input));
            router.push('/');
          });
        }}
      >
        {error && Object.keys(error.fields).length === 0 && (
          <Notice tone="danger">{error.message}</Notice>
        )}
        <Field
          label="Họ và tên"
          name="fullName"
          autoComplete="name"
          required
          error={error?.fields.fullName}
        />
        <Field
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          required
          error={error?.fields.email}
        />
        <Field
          label="Mật khẩu"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
          hint="Ít nhất 8 ký tự"
          error={error?.fields.password}
        />
        <Button type="submit" disabled={pending}>
          {pending ? 'Đang tạo…' : 'Tạo tài khoản'}
        </Button>
      </form>
      <p className="mt-5 text-sm">
        Đã có tài khoản?{' '}
        <Link href="/dang-nhap" className="font-semibold text-brand">
          Đăng nhập
        </Link>
      </p>
    </AuthLayout>
  );
}
