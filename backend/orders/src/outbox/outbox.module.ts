import { Module } from "@nestjs/common";
import { OutboxPublisher } from "./outbox.publisher.js";
import { OutboxService } from "./outbox.service.js";

@Module({
  providers: [OutboxService, OutboxPublisher],
  exports: [OutboxService],
})
export class OutboxModule {}
