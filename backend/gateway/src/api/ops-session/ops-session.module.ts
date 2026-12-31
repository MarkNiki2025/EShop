import { Module } from "@nestjs/common";
import { CredentialsModule } from "@/internal/credentials/credentials.module.js";
import { SessionsModule } from "@/internal/sessions/sessions.module.js";
import { OpsSessionController } from "./ops-session.controller.js";
import { OpsSessionService } from "./ops-session.service.js";

@Module({
  imports: [CredentialsModule, SessionsModule],
  controllers: [OpsSessionController],
  providers: [OpsSessionService],
})
export class OpsSessionModule {}
