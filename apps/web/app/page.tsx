import Link from 'next/link';
import { ProductGrid } from '@/components/product-grid';
import { getCategories, searchProducts, searchUrl } from '@/lib/catalog';

export default async function HomePage() {
  const [categories, newest] = await Promise.all([
    getCategories(),
    searchProducts({ limit: '12' }),
  ]);
  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8">
      <section className="rounded-xl bg-brand px-6 py-10 text-white">
        <h1 className="text-3xl font-bold text-balance">Mua của Shop Việt, an tâm hơn</h1>
        <p className="mt-2">Hàng từ nhiều Shop trong nước, sản phẩm được duyệt trước khi bán.</p>
      </section>
      {categories.length > 0 && (
        <nav aria-label="Danh mục">
          <h2 className="mb-3 text-lg font-bold">Danh mục</h2>
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {categories.map((category) => (
              <li key={category.id}>
                <Link
                  href={searchUrl({ category: category.slug })}
                  className="block rounded-xl bg-surface px-4 py-3 text-sm font-semibold hover:text-brand"
                >
                  {category.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
      <section>
        <h2 className="mb-3 text-lg font-bold">Mới lên kệ</h2>
        {newest?.items.length ? (
          <ProductGrid products={newest.items} />
        ) : (
          <p className="text-ink-soft">Chưa có sản phẩm nào.</p>
        )}
      </section>
    </div>
  );
}
