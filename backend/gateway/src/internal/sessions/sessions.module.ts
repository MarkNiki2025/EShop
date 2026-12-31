import { Module } from "@nestjs/common";
import { RefreshTokensModule } from "@/internal/refresh-tokens/refresh-tokens.module.js";
import { SessionsService } from "./sessions.service.js";

@Module({
  imports: [RefreshTokensModule],
  providers: [SessionsService],
  exports: [SessionsService],
})
export class SessionsModule {}
