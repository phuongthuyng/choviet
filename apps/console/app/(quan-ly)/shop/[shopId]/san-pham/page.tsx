import type { Metadata } from 'next';
import { ProductList } from '@/components/product-list';

export const metadata: Metadata = { title: 'Sản phẩm' };

export default async function ProductsPage({ params }: { params: Promise<{ shopId: string }> }) {
  return <ProductList shopId={(await params).shopId} />;
}
