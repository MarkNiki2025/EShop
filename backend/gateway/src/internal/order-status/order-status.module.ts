import { Module } from "@nestjs/common";
import { LiveUpdatesModule } from "@/api/live-updates/live-updates.module.js";
import { OrderStatusService } from "./order-status.service.js";

@Module({
  imports: [LiveUpdatesModule],
  providers: [OrderStatusService],
})
export class OrderStatusModule {}
