import { Module } from "@nestjs/common";
import { RefreshTokensModule } from "@/internal/refresh-tokens/refresh-tokens.module.js";
import { AuthController } from "./auth.controller.js";
import { AuthService } from "./auth.service.js";

@Module({
  imports: [RefreshTokensModule],
  controllers: [AuthController],
  providers: [AuthService],
})
export class AuthModule {}
