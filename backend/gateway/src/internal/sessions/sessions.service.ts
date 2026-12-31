import { Injectable } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import type { AuthTokens } from "@/common/auth-cookies.js";
import { RefreshTokensService } from "@/internal/refresh-tokens/refresh-tokens.service.js";

@Injectable()
export class SessionsService {
  constructor(
    private readonly jwt: JwtService,
    private readonly refreshTokens: RefreshTokensService,
  ) {}

  async start(userId: string): Promise<AuthTokens> {
    return {
      accessToken: await this.createAccessToken(userId),
      refreshToken: await this.refreshTokens.startSession(userId),
    };
  }

  async renew(refreshToken: string): Promise<AuthTokens | null> {
    const renewed = await this.refreshTokens.renew(refreshToken);
    if (!renewed) return null;
    return {
      accessToken: await this.createAccessToken(renewed.userId),
      refreshToken: renewed.refreshToken,
    };
  }

  async end(refreshToken: string): Promise<void> {
    await this.refreshTokens.endSession(refreshToken);
  }

  private async createAccessToken(userId: string): Promise<string> {
    return this.jwt.signAsync({}, { subject: userId });
  }
}
