import type { LoginRequest, Operator } from "@eshop/shared/contracts";
import { Injectable } from "@nestjs/common";
import type { AuthTokens } from "@/common/auth-cookies.js";
import { ApiException } from "@/common/filters/api.exception.js";
import { PrismaService } from "@/infra/prisma/prisma.service.js";
import { CredentialsService } from "@/internal/credentials/credentials.service.js";
import { SessionsService } from "@/internal/sessions/sessions.service.js";

export interface OperatorSignIn {
  operator: Operator;
  tokens: AuthTokens;
}

@Injectable()
export class OpsSessionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly credentials: CredentialsService,
    private readonly sessions: SessionsService,
  ) {}

  async login(request: LoginRequest): Promise<OperatorSignIn> {
    const user = await this.credentials.findUser(request);
    if (user?.role !== "operator") {
      throw new ApiException("INVALID_CREDENTIALS", "Wrong email or password");
    }
    const { id, name, email } = user;
    return {
      operator: { name, email },
      tokens: await this.sessions.start(id),
    };
  }

  async refresh(refreshToken: string): Promise<AuthTokens | null> {
    return this.sessions.renew(refreshToken);
  }

  async logout(refreshToken: string): Promise<void> {
    await this.sessions.end(refreshToken);
  }

  async getProfile(userId: string): Promise<Operator> {
    return this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { name: true, email: true },
    });
  }
}
