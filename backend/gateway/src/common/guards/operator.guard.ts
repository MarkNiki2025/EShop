import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { OPS_ACCESS_COOKIE } from "@/common/auth-cookies.js";
import { ApiException } from "@/common/filters/api.exception.js";
import { PrismaService } from "@/infra/prisma/prisma.service.js";
import type { AuthenticatedRequest } from "./access-token.guard.js";

@Injectable()
export class OperatorGuard implements CanActivate {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const userId = await this.readUserId(request.cookies[OPS_ACCESS_COOKIE]);
    await this.requireOperator(userId);
    request.userId = userId;
    return true;
  }

  private async readUserId(token: unknown): Promise<string> {
    try {
      const { sub } = await this.jwt.verifyAsync<{ sub: string }>(
        String(token),
      );
      return sub;
    } catch {
      throw new ApiException("UNAUTHORIZED", "Sign in to continue");
    }
  }

  private async requireOperator(userId: string): Promise<void> {
    const operator = await this.prisma.user.findUnique({
      where: { id: userId, role: "operator" },
    });
    if (!operator) {
      throw new ApiException("UNAUTHORIZED", "Sign in to continue");
    }
  }
}
