import { Module } from '@nestjs/common';
import { InventoryModule } from '../inventory/index.js';
import { ShopModule } from '../shop/index.js';
import { AdminProductController } from './admin-product.controller.js';
import { CategoryService } from './category.service.js';
import { ImageService } from './image.service.js';
import { ReviewService } from './review.service.js';
import { SellerProductController } from './seller-product.controller.js';
import { SellerProductService } from './seller-product.service.js';
import { StorefrontController } from './storefront.controller.js';
import { StorefrontService } from './storefront.service.js';

@Module({
  imports: [InventoryModule, ShopModule],
  controllers: [StorefrontController, SellerProductController, AdminProductController],
  providers: [
    CategoryService,
    ImageService,
    ReviewService,
    SellerProductService,
    StorefrontService,
  ],
})
export class CatalogModule {}
