import type {
  CreateProductResponse,
  ManagedProduct,
} from "@eshop/shared/contracts";
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from "@nestjs/common";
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
