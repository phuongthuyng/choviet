import type { Metadata } from 'next';
import { EditProduct } from '@/components/edit-product';

export const metadata: Metadata = { title: 'Sửa sản phẩm' };

interface Props {
  params: Promise<{ shopId: string; id: string }>;
}

export default async function EditProductPage({ params }: Props) {
  return <EditProduct {...await params} />;
}
