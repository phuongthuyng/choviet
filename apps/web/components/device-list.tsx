'use client';

import type { Session } from '@choviet/contracts';
import { Badge, Button, Card, Notice, api, useSession, useSubmit } from '@choviet/ui';
import Link from 'next/link';
import { useEffect, useState } from 'react';

const time = new Intl.DateTimeFormat('vi-VN', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'Asia/Ho_Chi_Minh',
});

const browsers = [
  ['Edge', /Edg\//],
  ['Cốc Cốc', /coc_coc/i],
  ['Chrome', /Chrome\//],
  ['Firefox', /Firefox\//],
  ['Safari', /Safari\//],
] as const;

function describeDevice(userAgent: string): string {
  const browser = browsers.find(([, pattern]) => pattern.test(userAgent))?.[0] ?? 'Trình duyệt';
  return `${browser} trên ${/Mobi|Android/.test(userAgent) ? 'điện thoại' : 'máy tính'}`;
}

export function DeviceList() {
  const { status, user } = useSession();
  const [sessions, setSessions] = useState<Session[] | null>(null);
  const { pending, error, submit } = useSubmit();
  const userId = user?.id;

  useEffect(() => {
    if (userId) void submit(async () => setSessions(await api<Session[]>('/v1/auth/sessions')));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- submit is recreated on every render
  }, [userId]);

  return (
    <Card>
      <h1 className="text-lg font-semibold">Thiết bị đăng nhập</h1>
      <div className="mt-4 grid gap-4">
        {status === 'error' && (
          <Notice tone="danger">Không tải được tài khoản, vui lòng thử lại.</Notice>
        )}
        {status === 'ready' && !user && (
          <p>
            Vui lòng{' '}
            <Link href="/dang-nhap" className="font-semibold text-brand">
              đăng nhập
            </Link>{' '}
            để xem thiết bị.
          </p>
        )}
        {error && <Notice tone="danger">{error.message}</Notice>}
        {!error && !sessions && (status === 'loading' || user) && (
          <p className="text-ink-soft">Đang tải…</p>
        )}
        {user && sessions && (
          <ul className="grid gap-4">
            {sessions.map((session) => (
              <li key={session.id} className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold">{describeDevice(session.device)}</p>
                  <p className="text-xs text-ink-soft">
                    Đăng nhập lúc {time.format(new Date(session.createdAt))}
                  </p>
                </div>
                {session.current ? (
                  <Badge tone="success">Hiện tại</Badge>
                ) : (
                  <Button
                    variant="outline"
                    disabled={pending}
                    onClick={() =>
                      void submit(async () => {
                        await api(`/v1/auth/sessions/${session.id}`, 'DELETE');
                        setSessions(sessions.filter((other) => other.id !== session.id));
                      })
                    }
                  >
                    Đăng xuất
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
        <p className="text-xs text-ink-soft">Thấy thiết bị lạ? Hãy đăng xuất thiết bị đó ngay.</p>
      </div>
    </Card>
  );
}
