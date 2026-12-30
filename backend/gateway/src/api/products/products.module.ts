import { Module } from "@nestjs/common";
import { LiveUpdatesModule } from "@/api/live-updates/live-updates.module.js";
import { ProductsController } from "./products.controller.js";
import { ProductsService } from "./products.service.js";

@Module({
  imports: [LiveUpdatesModule],
  controllers: [ProductsController],
  providers: [ProductsService],
})
export class ProductsModule {}
