import { Module } from "@nestjs/common";
import { DeadLetterMessagesService } from "./dead-letter-messages.service.js";

@Module({
  providers: [DeadLetterMessagesService],
  exports: [DeadLetterMessagesService],
})
export class DeadLetterMessagesModule {}
