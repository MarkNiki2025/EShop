import type { Product } from "@eshop/shared/contracts";
import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Res,
  StreamableFile,
} from "@nestjs/common";
import { SkipThrottle } from "@nestjs/throttler";
import type { Response } from "express";
import {
  PHOTO_CONTENT_TYPE,
  ProductPhotosService,
} from "@/internal/product-photos/product-photos.service.js";
import { ProductsService } from "./products.service.js";

const PHOTO_CACHE_CONTROL = "public, max-age=31536000, immutable";

@Controller("products")
export class ProductsController {
  constructor(
    private readonly products: ProductsService,
    private readonly photos: ProductPhotosService,
  ) {}

  @Get()
  async getProducts(): Promise<Product[]> {
    return this.products.getProducts();
  }

  @Get("photos/:id")
  @SkipThrottle()
  async getPhoto(
    @Param("id", ParseUUIDPipe) id: string,
    @Res({ passthrough: true }) response: Response,
  ): Promise<StreamableFile> {
    const content = await this.photos.getPhoto(id);
    response.setHeader("Cache-Control", PHOTO_CACHE_CONTROL);
    return new StreamableFile(content, { type: PHOTO_CONTENT_TYPE });
  }
}
