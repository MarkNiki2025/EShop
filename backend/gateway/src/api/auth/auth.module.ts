import { Module } from "@nestjs/common";
import { CredentialsModule } from "@/internal/credentials/credentials.module.js";
import { SessionsModule } from "@/internal/sessions/sessions.module.js";
import { AuthController } from "./auth.controller.js";
import { AuthService } from "./auth.service.js";

@Module({
  imports: [CredentialsModule, SessionsModule],
  controllers: [AuthController],
  providers: [AuthService],
})
export class AuthModule {}
