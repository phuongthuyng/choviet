import { type MyShop, type OpenShopInput, openShopSchema } from '@choviet/contracts';
import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { type CurrentUser, CurrentUserParam } from '../identity/index.js';
import { UuidPipe, ZodPipe } from '../platform/index.js';
import { ShopService } from './shop.service.js';

@Controller('v1/shops')
export class ShopController {
  constructor(private readonly shops: ShopService) {}

  @Post()
  open(
    @CurrentUserParam() user: CurrentUser,
    @Body(new ZodPipe(openShopSchema)) input: OpenShopInput,
  ): Promise<MyShop> {
    return this.shops.open(user.id, input);
  }

  @Get('mine')
  mine(@CurrentUserParam() user: CurrentUser): Promise<MyShop[]> {
    return this.shops.listMine(user.id);
  }

  @Get(':id')
  get(
    @CurrentUserParam() user: CurrentUser,
    @Param('id', new UuidPipe()) id: string,
  ): Promise<MyShop> {
    return this.shops.getMine(user.id, id);
  }
}
