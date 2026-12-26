'use client';

import { Button } from '@choviet/ui';
import Form from 'next/form';
import { useSearchParams } from 'next/navigation';

export function SearchForm() {
  const query = useSearchParams().get('q') ?? '';
  return (
    <Form action="/tim-kiem" role="search" className="order-last flex w-full md:order-none md:w-96">
      <input
        key={query}
        type="search"
        name="q"
        defaultValue={query}
        required
        maxLength={100}
        aria-label="Tìm sản phẩm"
        placeholder="Tìm sản phẩm"
        className="w-full min-w-0 rounded-l-lg border border-brand px-3 text-sm outline-none focus:ring-2 focus:ring-brand/20"
      />
      <Button type="submit" className="rounded-l-none">
        Tìm
      </Button>
    </Form>
  );
}
