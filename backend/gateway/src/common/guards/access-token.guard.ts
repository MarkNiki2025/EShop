import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import type { Request } from "express";
import { ACCESS_COOKIE } from "@/common/auth-cookies.js";
import { ApiException } from "@/common/filters/api.exception.js";

export type AuthenticatedRequest = Request & { userId?: string };

@Injectable()
export class AccessTokenGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    request.userId = await this.readUserId(request.cookies[ACCESS_COOKIE]);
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
}
