import type { Metadata } from 'next';
import { ShopReview } from '@/components/shop-review';

export const metadata: Metadata = { title: 'Duyệt Shop' };

export default function ShopReviewPage() {
  return <ShopReview />;
}
