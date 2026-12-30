import { Module } from "@nestjs/common";
import { OrdersModule } from "@/internal/orders/orders.module.js";
import { OrderExpiryService } from "./order-expiry.service.js";

@Module({
  imports: [OrdersModule],
  providers: [OrderExpiryService],
})
export class OrderExpiryModule {}
