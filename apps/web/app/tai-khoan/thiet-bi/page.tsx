import type { Metadata } from 'next';
import { DeviceList } from '@/components/device-list';

export const metadata: Metadata = { title: 'Thiết bị đăng nhập' };

export default function DevicesPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <DeviceList />
    </div>
  );
}
