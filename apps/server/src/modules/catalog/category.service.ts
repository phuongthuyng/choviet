import type { Category, CategoryRef } from '@choviet/contracts';
import { Injectable } from '@nestjs/common';
import { AppError, Database } from '../platform/index.js';

@Injectable()
export class CategoryService {
  constructor(private readonly db: Database) {}

  async tree(): Promise<Category[]> {
    const rows = await this.db.client.category.findMany({ orderBy: { position: 'asc' } });
    const childrenOf = (parentId: string | null): Category[] =>
      rows
        .filter((row) => row.parentId === parentId)
        .map(({ id, name, slug }) => ({ id, name, slug, children: childrenOf(id) }));
    return childrenOf(null);
  }

  // Products go into the most specific level, so browsing a parent can simply include its children.
  async requireLeaf(id: string): Promise<void> {
    const category = await this.db.client.category.findUnique({
      where: { id },
      select: { _count: { select: { children: true } } },
    });
    if (!category || category._count.children > 0) {
      throw new AppError(400, 'VALIDATION_FAILED', 'Thông tin chưa hợp lệ', {
        fields: { categoryId: 'Vui lòng chọn ngành hàng cụ thể' },
      });
    }
  }

  async idsUnder(slug: string): Promise<string[]> {
    const rows = await this.db.client.category.findMany({
      where: { OR: [{ slug }, { parent: { slug } }] },
      select: { id: true },
    });
    return rows.map((row) => row.id);
  }

  async path(id: string): Promise<CategoryRef[]> {
    const row = await this.db.client.category.findUniqueOrThrow({
      where: { id },
      include: { parent: true },
    });
    return [row.parent, row].flatMap((item) =>
      item ? [{ name: item.name, slug: item.slug }] : [],
    );
  }
}
