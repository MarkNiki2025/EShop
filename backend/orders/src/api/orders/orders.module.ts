import { Module } from "@nestjs/common";
import { OutboxModule } from "@/outbox/outbox.module.js";
import { OrdersService } from "./orders.service.js";

@Module({
  imports: [OutboxModule],
  providers: [OrdersService],
})
export class OrdersModule {}
