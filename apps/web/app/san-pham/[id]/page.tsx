import { Card } from '@choviet/ui';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { ProductGallery } from '@/components/product-gallery';
import { VariantPicker } from '@/components/variant-picker';
import { getProduct, searchUrl } from '@/lib/catalog';

const loadProduct = cache(getProduct);

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await loadProduct((await params).id);
  if (!product) return { title: 'Không tìm thấy sản phẩm' };
  return { title: product.name, description: product.description.slice(0, 160) };
}

export default async function ProductPage({ params }: Props) {
  const product = await loadProduct((await params).id);
  if (!product) notFound();

  return (
    <div className="mx-auto grid max-w-6xl gap-5 px-4 py-6">
      <nav aria-label="Đường dẫn" className="flex flex-wrap gap-2 text-xs text-ink-soft">
        <Link href="/">Trang chủ</Link>
        {product.categories.map((category) => (
          <span key={category.slug}>
            / <Link href={searchUrl({ category: category.slug })}>{category.name}</Link>
          </span>
        ))}
      </nav>
      <Card className="grid gap-8 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <ProductGallery images={product.images} name={product.name} />
        <div className="grid content-start gap-5">
          <h1 className="text-xl font-bold">{product.name}</h1>
          <VariantPicker optionNames={product.optionNames} skus={product.skus} />
          <p className="border-t border-line pt-4 text-sm">
            Bán bởi <span className="font-semibold">{product.shop.name}</span>
          </p>
        </div>
      </Card>
      <Card>
        <h2 className="mb-3 font-bold">Mô tả sản phẩm</h2>
        <p className="text-sm leading-6 whitespace-pre-line">{product.description}</p>
      </Card>
    </div>
  );
}
