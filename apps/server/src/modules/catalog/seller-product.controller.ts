import {
  type CreateProductInput,
  type ListShopProductsQuery,
  MAX_IMAGE_BYTES,
  type NewSkuInput,
  type Page,
  type ProductContentInput,
  type ProductImage,
  type SellerProduct,
  type UpdateSkuInput,
  createProductSchema,
  listShopProductsSchema,
  newSkuSchema,
  productContentSchema,
  updateSkuSchema,
} from '@choviet/contracts';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { type CurrentUser, CurrentUserParam } from '../identity/index.js';
import { AppError, UuidPipe, ZodPipe } from '../platform/index.js';
import { SellerProductService } from './seller-product.service.js';

@Controller('v1/shops/:shopId')
export class SellerProductController {
  constructor(private readonly products: SellerProductService) {}

  @Post('images')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_IMAGE_BYTES, files: 1 } }))
  uploadImage(
    @CurrentUserParam() user: CurrentUser,
    @Param('shopId', new UuidPipe()) shopId: string,
    @UploadedFile() file?: { buffer: Buffer },
  ): Promise<ProductImage> {
    if (!file) throw new AppError(400, 'IMAGE_INVALID', 'Vui lòng chọn ảnh');
    return this.products.uploadImage(user.id, shopId, file.buffer);
  }

  @Post('products')
  create(
    @CurrentUserParam() user: CurrentUser,
    @Param('shopId', new UuidPipe()) shopId: string,
    @Body(new ZodPipe(createProductSchema)) input: CreateProductInput,
  ): Promise<SellerProduct> {
    return this.products.create(user.id, shopId, input);
  }

  @Get('products')
  list(
    @CurrentUserParam() user: CurrentUser,
    @Param('shopId', new UuidPipe()) shopId: string,
    @Query(new ZodPipe(listShopProductsSchema)) query: ListShopProductsQuery,
  ): Promise<Page<SellerProduct>> {
    return this.products.list(user.id, shopId, query);
  }

  @Get('products/:id')
  get(
    @CurrentUserParam() user: CurrentUser,
    @Param('shopId', new UuidPipe()) shopId: string,
    @Param('id', new UuidPipe()) id: string,
  ): Promise<SellerProduct> {
    return this.products.get(user.id, shopId, id);
  }

  @Put('products/:id')
  updateContent(
    @CurrentUserParam() user: CurrentUser,
    @Param('shopId', new UuidPipe()) shopId: string,
    @Param('id', new UuidPipe()) id: string,
    @Body(new ZodPipe(productContentSchema)) input: ProductContentInput,
  ): Promise<SellerProduct> {
    return this.products.updateContent(user.id, shopId, id, input);
  }

  @Post('products/:id/hide')
  @HttpCode(200)
  hide(
    @CurrentUserParam() user: CurrentUser,
    @Param('shopId', new UuidPipe()) shopId: string,
    @Param('id', new UuidPipe()) id: string,
  ): Promise<SellerProduct> {
    return this.products.setVisible(user.id, shopId, id, false);
  }

  @Post('products/:id/show')
  @HttpCode(200)
  show(
    @CurrentUserParam() user: CurrentUser,
    @Param('shopId', new UuidPipe()) shopId: string,
    @Param('id', new UuidPipe()) id: string,
  ): Promise<SellerProduct> {
    return this.products.setVisible(user.id, shopId, id, true);
  }

  @Post('products/:id/skus')
  addSku(
    @CurrentUserParam() user: CurrentUser,
    @Param('shopId', new UuidPipe()) shopId: string,
    @Param('id', new UuidPipe()) id: string,
    @Body(new ZodPipe(newSkuSchema)) input: NewSkuInput,
  ): Promise<SellerProduct> {
    return this.products.addSku(user.id, shopId, id, input);
  }

  @Put('products/:id/skus/:skuId')
  updateSku(
    @CurrentUserParam() user: CurrentUser,
    @Param('shopId', new UuidPipe()) shopId: string,
    @Param('id', new UuidPipe()) id: string,
    @Param('skuId', new UuidPipe()) skuId: string,
    @Body(new ZodPipe(updateSkuSchema)) input: UpdateSkuInput,
  ): Promise<SellerProduct> {
    return this.products.updateSku(user.id, shopId, id, skuId, input);
  }
}
