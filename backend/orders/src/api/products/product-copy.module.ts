import { Module } from "@nestjs/common";
import { ProductCopyService } from "./product-copy.service.js";

@Module({
  providers: [ProductCopyService],
})
export class ProductCopyModule {}
