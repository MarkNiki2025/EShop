import type { Product } from "@eshop/shared/contracts";
import { Controller, Get } from "@nestjs/common";
import { ProductsService } from "./products.service.js";

@Controller("products")
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  @Get()
  async getProducts(): Promise<Product[]> {
    return this.products.getProducts();
  }
}
