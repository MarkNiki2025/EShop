import { Module } from "@nestjs/common";
import { KafkaMessagesModule } from "@/internal/kafka-messages/kafka-messages.module.js";
import { OrdersController } from "./orders.controller.js";
import { OrdersService } from "./orders.service.js";

@Module({
  imports: [KafkaMessagesModule],
  controllers: [OrdersController],
  providers: [OrdersService],
})
export class OrdersModule {}
