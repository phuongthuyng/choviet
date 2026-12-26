'use client';

import type { ProductDetail } from '@choviet/contracts';
import { formatMoney } from '@choviet/ui';
import { useState } from 'react';

export function VariantPicker({ optionNames, skus }: Pick<ProductDetail, 'optionNames' | 'skus'>) {
  const firstAvailable = skus.find((sku) => sku.available > 0) ?? skus[0]!;
  const [selected, setSelected] = useState(firstAvailable.optionValues);
  const matches = (values: string[]) =>
    skus.find((sku) => sku.optionValues.every((value, index) => value === values[index]));
  const sku = matches(selected);

  // Not every combination exists, so picking one option may move the other to one that does.
  function pick(position: number, value: string) {
    const wanted = selected.with(position, value);
    const next =
      matches(wanted) ?? skus.find((candidate) => candidate.optionValues[position] === value);
    if (next) setSelected(next.optionValues);
  }

  return (
    <div className="grid gap-5">
      <p className="rounded-lg bg-brand-soft px-4 py-3 text-3xl font-bold text-brand">
        {sku && formatMoney(sku.priceAmount)}
      </p>
      {optionNames.map((name, position) => (
        <fieldset key={name} className="flex flex-wrap items-center gap-2">
          <legend className="mb-2 text-sm text-ink-soft">{name}</legend>
          {[...new Set(skus.map((item) => item.optionValues[position]!))].map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={selected[position] === value}
              onClick={() => pick(position, value)}
              className="rounded-full border border-line px-4 py-2 text-sm aria-pressed:border-brand aria-pressed:bg-brand-soft aria-pressed:font-semibold aria-pressed:text-brand"
            >
              {value}
            </button>
          ))}
        </fieldset>
      ))}
      <p role="status" className="text-sm">
        {sku && sku.available > 0 ? (
          `Còn ${sku.available} sản phẩm`
        ) : (
          <span className="font-semibold text-danger">Hết hàng</span>
        )}
      </p>
    </div>
  );
}
