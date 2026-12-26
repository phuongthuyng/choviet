import type { Metadata } from 'next';
import { ProductReview } from '@/components/product-review';

export const metadata: Metadata = { title: 'Duyệt sản phẩm' };

export default function ProductReviewPage() {
  return <ProductReview />;
}
