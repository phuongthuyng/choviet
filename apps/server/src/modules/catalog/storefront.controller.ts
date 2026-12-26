import {
  type Category,
  type Page,
  type ProductCard,
  type ProductDetail,
  type SearchProductsQuery,
  searchProductsSchema,
} from '@choviet/contracts';
import { Controller, Get, Param, Query } from '@nestjs/common';
import { Public } from '../identity/index.js';
import { UuidPipe, ZodPipe } from '../platform/index.js';
import { CategoryService } from './category.service.js';
import { StorefrontService } from './storefront.service.js';

@Public()
@Controller('v1')
export class StorefrontController {
  constructor(
    private readonly storefront: StorefrontService,
    private readonly categoryService: CategoryService,
  ) {}

  @Get('categories')
  categories(): Promise<Category[]> {
    return this.categoryService.tree();
  }

  @Get('products')
  search(
    @Query(new ZodPipe(searchProductsSchema)) query: SearchProductsQuery,
  ): Promise<Page<ProductCard>> {
    return this.storefront.search(query);
  }

  @Get('products/:id')
  detail(@Param('id', new UuidPipe()) id: string): Promise<ProductDetail> {
    return this.storefront.detail(id);
  }
}
