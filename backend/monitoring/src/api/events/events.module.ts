import { Module } from "@nestjs/common";
import { KafkaMessagesModule } from "@/internal/kafka-messages/kafka-messages.module.js";
import { EventsController } from "./events.controller.js";
import { EventsService } from "./events.service.js";

@Module({
  imports: [KafkaMessagesModule],
  controllers: [EventsController],
  providers: [EventsService],
})
export class EventsModule {}
