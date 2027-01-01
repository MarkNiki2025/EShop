import { Module } from "@nestjs/common";
import { StockChangesService } from "./stock-changes.service.js";

@Module({
  providers: [StockChangesService],
  exports: [StockChangesService],
})
export class StockChangesModule {}
