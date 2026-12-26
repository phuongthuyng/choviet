import {
  type ListShopsQuery,
  type Page,
  type RejectShopInput,
  type Shop,
  listShopsSchema,
  rejectShopSchema,
} from '@choviet/contracts';
import { Body, Controller, Get, HttpCode, Ip, Param, Post, Query } from '@nestjs/common';
import { type CurrentUser, CurrentUserParam, PlatformRoles } from '../identity/index.js';
import { UuidPipe, ZodPipe } from '../platform/index.js';
import { ShopService } from './shop.service.js';

@PlatformRoles('admin', 'moderator')
@Controller('v1/admin/shops')
export class AdminShopController {
  constructor(private readonly shops: ShopService) {}

  @Get()
  list(@Query(new ZodPipe(listShopsSchema)) query: ListShopsQuery): Promise<Page<Shop>> {
    return this.shops.listForReview(query);
  }

  @Post(':id/approve')
  @HttpCode(200)
  approve(
    @CurrentUserParam() user: CurrentUser,
    @Ip() ip: string,
    @Param('id', new UuidPipe()) id: string,
  ): Promise<Shop> {
    return this.shops.approve(id, { id: user.id, ip });
  }

  @Post(':id/reject')
  @HttpCode(200)
  reject(
    @CurrentUserParam() user: CurrentUser,
    @Ip() ip: string,
    @Param('id', new UuidPipe()) id: string,
    @Body(new ZodPipe(rejectShopSchema)) input: RejectShopInput,
  ): Promise<Shop> {
    return this.shops.reject(id, { id: user.id, ip }, input.reason);
  }
}
