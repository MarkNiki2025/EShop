import { Module } from "@nestjs/common";
import { DeadLetterReplayService } from "./dead-letter-replay.service.js";

@Module({
  providers: [DeadLetterReplayService],
  exports: [DeadLetterReplayService],
})
export class DeadLetterReplayModule {}
