import { createHash, randomBytes, randomUUID } from "node:crypto";
import { Injectable } from "@nestjs/common";
import { SESSION_LIFETIME_MS } from "@/common/auth-cookies.js";
import { PrismaService } from "@/infra/prisma/prisma.service.js";
import { decideRefresh } from "./refresh-token.domain.js";

const TOKEN_BYTES = 32;

interface Session {
  userId: string;
  sessionId: string;
}

export interface RenewedToken {
  userId: string;
  refreshToken: string;
}

@Injectable()
export class RefreshTokensService {
  constructor(private readonly prisma: PrismaService) {}

  async startSession(userId: string): Promise<string> {
    await this.prisma.refreshToken.deleteMany({
      where: { userId, expiresAt: { lt: new Date() } },
    });
    return this.createToken({ userId, sessionId: randomUUID() });
  }

  async renew(refreshToken: string): Promise<RenewedToken | null> {
    const now = new Date();
    const token = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: hashToken(refreshToken) },
    });
    if (!token) return null;

    const decision = decideRefresh(token, now);
    if (decision === "revokeSession") await this.revokeSession(token.sessionId);
    if (decision !== "renew") return null;

    await this.prisma.refreshToken.updateMany({
      where: { id: token.id, replacedAt: null },
      data: { replacedAt: now },
    });
    return {
      userId: token.userId,
      refreshToken: await this.createToken(token),
    };
  }

  async endSession(refreshToken: string): Promise<void> {
    const token = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: hashToken(refreshToken) },
    });
    if (token) await this.revokeSession(token.sessionId);
  }

  private async createToken({ userId, sessionId }: Session): Promise<string> {
    const refreshToken = randomBytes(TOKEN_BYTES).toString("base64url");
    await this.prisma.refreshToken.create({
      data: {
        userId,
        sessionId,
        tokenHash: hashToken(refreshToken),
        expiresAt: new Date(Date.now() + SESSION_LIFETIME_MS),
      },
    });
    return refreshToken;
  }

  private async revokeSession(sessionId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { sessionId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
}

function hashToken(refreshToken: string): string {
  return createHash("sha256").update(refreshToken).digest("hex");
}
