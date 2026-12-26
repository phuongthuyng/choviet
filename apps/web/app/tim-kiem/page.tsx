import type { ProductSort } from '@choviet/contracts';
import { Button, Card, Field, Notice } from '@choviet/ui';
import type { Metadata } from 'next';
import Form from 'next/form';
import Link from 'next/link';
import { ProductGrid } from '@/components/product-grid';
import { type SearchParams, getCategories, searchProducts, searchUrl } from '@/lib/catalog';

export const metadata: Metadata = { title: 'Tìm sản phẩm' };

const sorts: Record<ProductSort, string> = {
  newest: 'Mới nhất',
  price_asc: 'Giá thấp đến cao',
  price_desc: 'Giá cao đến thấp',
};

const linkStyle = 'text-sm aria-[current=true]:font-semibold aria-[current=true]:text-brand';

interface Props {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function SearchPage({ searchParams }: Props) {
  const raw = await searchParams;
  const text = (name: string) => (typeof raw[name] === 'string' ? raw[name] : undefined);
  const filters: SearchParams = {
    q: text('q'),
    category: text('category'),
    minPrice: text('minPrice'),
    maxPrice: text('maxPrice'),
    sort: text('sort'),
  };
  const [categories, page] = await Promise.all([
    getCategories(),
    searchProducts({ ...filters, cursor: text('cursor') }),
  ]);
  const current = categories
    .flatMap((category) => [category, ...category.children])
    .find((category) => category.slug === filters.category);

  return (
    <div className="mx-auto grid max-w-6xl items-start gap-5 px-4 py-8 md:grid-cols-[220px_1fr]">
      <Card id="bo-loc" className="order-last grid gap-5 p-4 md:order-none">
        <nav aria-label="Lọc theo danh mục">
          <h2 className="mb-2 text-sm font-bold">Danh mục</h2>
          <ul className="grid gap-2">
            <li>
              <Link
                href={searchUrl({ ...filters, category: undefined })}
                aria-current={!filters.category}
                className={linkStyle}
              >
                Tất cả
              </Link>
            </li>
            {categories.map((category) => (
              <li key={category.id}>
                <Link
                  href={searchUrl({ ...filters, category: category.slug })}
                  aria-current={category.slug === filters.category}
                  className={linkStyle}
                >
                  {category.name}
                </Link>
                {[category, ...category.children].some(
                  (item) => item.slug === filters.category,
                ) && (
                  <ul className="mt-2 grid gap-2 pl-3">
                    {category.children.map((child) => (
                      <li key={child.id}>
                        <Link
                          href={searchUrl({ ...filters, category: child.slug })}
                          aria-current={child.slug === filters.category}
                          className={linkStyle}
                        >
                          {child.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </nav>
        <Form action="/tim-kiem" className="grid gap-3">
          <h2 className="text-sm font-bold">Khoảng giá</h2>
          {(['q', 'category', 'sort'] as const).map(
            (name) =>
              filters[name] && <input key={name} type="hidden" name={name} value={filters[name]} />,
          )}
          <Field
            label="Từ (đồng)"
            name="minPrice"
            type="number"
            min={0}
            max={1_000_000_000}
            defaultValue={filters.minPrice}
          />
          <Field
            label="Đến (đồng)"
            name="maxPrice"
            type="number"
            min={0}
            max={1_000_000_000}
            defaultValue={filters.maxPrice}
          />
          <Button type="submit">Áp dụng</Button>
        </Form>
      </Card>
      <div className="grid gap-4">
        <h1 className="text-xl font-bold">
          {filters.q ? `Kết quả cho “${filters.q}”` : (current?.name ?? 'Tất cả sản phẩm')}
        </h1>
        <nav aria-label="Sắp xếp" className="flex flex-wrap gap-2">
          <a
            href="#bo-loc"
            className="rounded-full border border-brand px-3 py-1.5 text-sm font-semibold text-brand md:hidden"
          >
            Bộ lọc
          </a>
          {Object.entries(sorts).map(([sort, label]) => (
            <Link
              key={sort}
              href={searchUrl({ ...filters, sort })}
              aria-current={(filters.sort ?? 'newest') === sort}
              className="rounded-full bg-surface px-3 py-1.5 text-sm aria-[current=true]:bg-brand-soft aria-[current=true]:font-semibold aria-[current=true]:text-brand"
            >
              {label}
            </Link>
          ))}
        </nav>
        {!page && <Notice tone="danger">Bộ lọc chưa hợp lệ, vui lòng chọn lại.</Notice>}
        {page?.items.length === 0 && (
          <p className="py-10 text-center text-ink-soft">
            Không tìm thấy sản phẩm nào. Thử từ khoá ngắn hơn hoặc bỏ bớt bộ lọc.
          </p>
        )}
        {page && <ProductGrid products={page.items} />}
        {page?.nextCursor && (
          <Link
            href={searchUrl({ ...filters, cursor: page.nextCursor })}
            className="justify-self-center rounded-lg border border-brand bg-surface px-4 py-2.5 text-sm font-semibold text-brand"
          >
            Trang sau
          </Link>
        )}
      </div>
    </div>
  );
}
