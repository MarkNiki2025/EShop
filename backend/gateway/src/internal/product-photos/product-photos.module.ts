import { Module } from "@nestjs/common";
import { ProductPhotosService } from "./product-photos.service.js";

@Module({
  providers: [ProductPhotosService],
  exports: [ProductPhotosService],
})
export class ProductPhotosModule {}
