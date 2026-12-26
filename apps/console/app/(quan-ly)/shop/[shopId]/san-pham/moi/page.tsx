import type { Metadata } from 'next';
import { NewProduct } from '@/components/new-product';

export const metadata: Metadata = { title: 'Thêm sản phẩm' };

export default async function NewProductPage({ params }: { params: Promise<{ shopId: string }> }) {
  return <NewProduct shopId={(await params).shopId} />;
}
