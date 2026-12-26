'use client';

import type { User } from '@choviet/contracts';
import { api } from './api';
import { Button, Field, Notice } from './controls';
import { useSession } from './session';
import { useSubmit } from './use-submit';

export function LoginForm({ onSuccess }: { onSuccess: () => void }) {
  const { setUser } = useSession();
  const { pending, error, submit } = useSubmit();

  return (
    <form
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        const input = Object.fromEntries(new FormData(event.currentTarget));
        void submit(async () => {
          setUser(await api<User>('/v1/auth/login', 'POST', input));
          onSuccess();
        });
      }}
    >
      {error && !error.fields.email && !error.fields.password && (
        <Notice tone="danger">{error.message}</Notice>
      )}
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
        autoComplete="current-password"
        required
        error={error?.fields.password}
      />
      <Button type="submit" disabled={pending}>
        {pending ? 'Đang đăng nhập…' : 'Đăng nhập'}
      </Button>
    </form>
  );
}
