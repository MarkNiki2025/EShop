import { Module } from "@nestjs/common";
import { AuthController } from "./auth.controller.js";
import { AuthService } from "./auth.service.js";
import { RefreshTokensService } from "./refresh-tokens.service.js";

@Module({
  controllers: [AuthController],
  providers: [AuthService, RefreshTokensService],
})
export class AuthModule {}
