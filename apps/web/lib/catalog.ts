import type {
  Category,
  Page,
  ProductCard,
  ProductDetail,
  SearchProductsQuery,
} from '@choviet/contracts';

const apiUrl = process.env.API_URL ?? 'http://localhost:4100';

async function load<T>(path: string): Promise<T | null> {
  // Prices and stock change at any time, so catalog pages are always rendered fresh.
  const response = await fetch(`${apiUrl}/v1${path}`, { cache: 'no-store' });
  if (response.status === 404 || response.status === 400) return null;
  if (!response.ok) throw new Error(`API answered ${response.status} for ${path}`);
  return (await response.json()) as T;
}

export type SearchParams = Partial<Record<keyof SearchProductsQuery, string>>;

export function searchUrl(params: SearchParams): string {
  const query = new URLSearchParams();
  for (const [name, value] of Object.entries(params)) if (value) query.set(name, value);
  return `/tim-kiem?${query}`;
}

export const searchProducts = (params: SearchParams) =>
  load<Page<ProductCard>>(`/products${searchUrl(params).slice('/tim-kiem'.length)}`);

export const getProduct = (id: string) =>
  load<ProductDetail>(`/products/${encodeURIComponent(id)}`);

export const getCategories = async () => (await load<Category[]>('/categories')) ?? [];
