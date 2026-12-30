import { type ExecutionContext, Injectable } from "@nestjs/common";
import type { Request } from "express";
import { ACCESS_COOKIE } from "@/common/auth-cookies.js";
import { AccessTokenGuard } from "./access-token.guard.js";

@Injectable()
export class OptionalAccessTokenGuard extends AccessTokenGuard {
  override async canActivate(context: ExecutionContext): Promise<boolean> {
    const { cookies } = context.switchToHttp().getRequest<Request>();
    const isGuest = !cookies[ACCESS_COOKIE];
    return isGuest || super.canActivate(context);
  }
}
