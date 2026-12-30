import { Module } from "@nestjs/common";
import { OutboxModule } from "@/outbox/outbox.module.js";
import { StockService } from "./stock.service.js";

@Module({
  imports: [OutboxModule],
  providers: [StockService],
})
export class StockModule {}
