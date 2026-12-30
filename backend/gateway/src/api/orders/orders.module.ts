import { Module } from "@nestjs/common";
import { OrderStatusService } from "./order-status.service.js";
import { OrdersController } from "./orders.controller.js";
import { OrdersService } from "./orders.service.js";

@Module({
  controllers: [OrdersController],
  providers: [OrdersService, OrderStatusService],
})
export class OrdersModule {}
