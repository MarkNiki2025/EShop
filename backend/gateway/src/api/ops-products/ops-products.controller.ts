import {
  type CreateProductResponse,
  type ManagedProduct,
  PRODUCT_PHOTO_FIELD,
  PRODUCT_PHOTO_MAX_BYTES,
  type UploadProductPhotoResponse,
} from "@eshop/shared/contracts";
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseFilePipe,
  ParseUUIDPipe,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { SkipThrottle } from "@nestjs/throttler";
import { IdempotencyKey } from "@/common/decorators/idempotency-key.decorator.js";
import {
  RequestContext,
  type RequestSource,
} from "@/common/decorators/request-context.decorator.js";
import { OperatorGuard } from "@/common/guards/operator.guard.js";
import { ChangeStockDto } from "./dto/change-stock.dto.js";
import { CreateProductDto } from "./dto/create-product.dto.js";
import { OpsProductsService } from "./ops-products.service.js";

@Controller("ops/products")
@SkipThrottle()
@UseGuards(OperatorGuard)
export class OpsProductsController {
  constructor(private readonly products: OpsProductsService) {}

  @Get()
  async getProducts(): Promise<ManagedProduct[]> {
    return this.products.getProducts();
  }

  @Post()
  @HttpCode(HttpStatus.ACCEPTED)
  async createProduct(
    @RequestContext() { correlationId }: RequestSource,
    @IdempotencyKey(ParseUUIDPipe) productId: string,
    @Body() request: CreateProductDto,
  ): Promise<CreateProductResponse> {
    await this.products.createProduct({ productId, correlationId, request });
    return { productId };
  }

  @Post("photos")
  @UseInterceptors(
    FileInterceptor(PRODUCT_PHOTO_FIELD, {
      limits: { fileSize: PRODUCT_PHOTO_MAX_BYTES, files: 1 },
    }),
  )
  async uploadPhoto(
    @IdempotencyKey(ParseUUIDPipe) photoId: string,
    @UploadedFile(new ParseFilePipe()) { buffer }: Express.Multer.File,
  ): Promise<UploadProductPhotoResponse> {
    return this.products.uploadPhoto(photoId, buffer);
  }

  @Post(":id/stock-changes")
  @HttpCode(HttpStatus.ACCEPTED)
  async changeStock(
    @RequestContext() { correlationId }: RequestSource,
    @IdempotencyKey() idempotencyKey: string,
    @Param("id", ParseUUIDPipe) productId: string,
    @Body() { change }: ChangeStockDto,
  ): Promise<void> {
    await this.products.changeStock({
      productId,
      change,
      idempotencyKey,
      correlationId,
    });
  }
}
