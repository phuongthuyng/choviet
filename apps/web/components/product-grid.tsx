import type { ProductCard } from '@choviet/contracts';
import { formatMoney } from '@choviet/ui';
import Link from 'next/link';

export function ProductGrid({ products }: { products: ProductCard[] }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {products.map((product) => (
        <li key={product.id}>
          <Link
            href={`/san-pham/${product.id}`}
            className="block h-full overflow-hidden rounded-xl bg-surface transition-shadow hover:shadow-md"
          >
            <img
              src={product.image.thumbnailUrl}
              alt=""
              loading="lazy"
              className="aspect-square w-full object-cover"
            />
            <div className="grid gap-1.5 p-3">
              <p className="line-clamp-2 min-h-10 text-sm">{product.name}</p>
              <p className="text-lg font-bold text-brand">{formatMoney(product.minPriceAmount)}</p>
              {product.soldOut && <p className="text-xs font-semibold text-danger">Hết hàng</p>}
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
