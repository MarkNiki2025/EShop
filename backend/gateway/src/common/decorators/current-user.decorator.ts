import { createParamDecorator, type ExecutionContext } from "@nestjs/common";
import { ApiException } from "@/common/filters/api.exception.js";
import type { AuthenticatedRequest } from "@/common/guards/access-token.guard.js";

export const CurrentUserId = createParamDecorator(
  (_data: unknown, context: ExecutionContext): string => getUserId(context),
);

export function getUserId(context: ExecutionContext): string {
  const { userId } = context.switchToHttp().getRequest<AuthenticatedRequest>();
  if (!userId) throw new ApiException("UNAUTHORIZED", "Sign in to continue");
  return userId;
}
