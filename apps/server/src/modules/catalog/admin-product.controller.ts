import {
  type ApproveProductInput,
  type Page,
  type RejectProductInput,
  type ReviewProduct,
  type ReviewQueueQuery,
  approveProductSchema,
  rejectProductSchema,
  reviewQueueSchema,
} from '@choviet/contracts';
import { Body, Controller, Get, HttpCode, Ip, Param, Post, Query } from '@nestjs/common';
import { type CurrentUser, CurrentUserParam, PlatformRoles } from '../identity/index.js';
import { UuidPipe, ZodPipe } from '../platform/index.js';
import { ReviewService } from './review.service.js';

@PlatformRoles('admin', 'moderator')
@Controller('v1/admin/products')
export class AdminProductController {
  constructor(private readonly reviews: ReviewService) {}

  @Get()
  queue(
    @Query(new ZodPipe(reviewQueueSchema)) query: ReviewQueueQuery,
  ): Promise<Page<ReviewProduct>> {
    return this.reviews.queue(query);
  }

  @Post(':id/approve')
  @HttpCode(204)
  approve(
    @CurrentUserParam() user: CurrentUser,
    @Ip() ip: string,
    @Param('id', new UuidPipe()) id: string,
    @Body(new ZodPipe(approveProductSchema)) input: ApproveProductInput,
  ): Promise<void> {
    return this.reviews.approve(id, input.version, { id: user.id, ip });
  }

  @Post(':id/reject')
  @HttpCode(204)
  reject(
    @CurrentUserParam() user: CurrentUser,
    @Ip() ip: string,
    @Param('id', new UuidPipe()) id: string,
    @Body(new ZodPipe(rejectProductSchema)) input: RejectProductInput,
  ): Promise<void> {
    return this.reviews.reject(id, input.version, { id: user.id, ip }, input.reason);
  }
}
