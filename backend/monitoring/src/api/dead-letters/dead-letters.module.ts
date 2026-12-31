import { Module } from "@nestjs/common";
import { DeadLetterReplayModule } from "@/internal/dead-letter-replay/dead-letter-replay.module.js";
import { DeadLettersController } from "./dead-letters.controller.js";
import { DeadLettersService } from "./dead-letters.service.js";

@Module({
  imports: [DeadLetterReplayModule],
  controllers: [DeadLettersController],
  providers: [DeadLettersService],
})
export class DeadLettersModule {}
