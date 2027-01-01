import { Module } from "@nestjs/common";
import { StockChangesModule } from "@/internal/stock-changes/stock-changes.module.js";
import { OpsProductsController } from "./ops-products.controller.js";
import { OpsProductsService } from "./ops-products.service.js";

@Module({
  imports: [StockChangesModule],
  controllers: [OpsProductsController],
  providers: [OpsProductsService],
})
export class OpsProductsModule {}
