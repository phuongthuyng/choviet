import type { ProductStatus } from '@choviet/contracts';
import type { Tone } from '@choviet/ui';

export const productStatusLabels: Record<ProductStatus, { label: string; tone: Tone }> = {
  active: { label: 'Đang bán', tone: 'success' },
  pending: { label: 'Chờ duyệt', tone: 'warning' },
  rejected: { label: 'Bị từ chối', tone: 'danger' },
  hidden: { label: 'Đã ẩn', tone: 'warning' },
};
