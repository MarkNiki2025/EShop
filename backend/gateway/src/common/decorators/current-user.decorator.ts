import { ApiException } from "@eshop/shared/backend-infra";
import { createParamDecorator, type ExecutionContext } from "@nestjs/common";
import type { AuthenticatedRequest } from "@/common/guards/access-token.guard.js";

export const CurrentUserId = createParamDecorator(
  (_data: unknown, context: ExecutionContext): string => getUserId(context),
);

export function getUserId(context: ExecutionContext): string {
  const { userId } = context.switchToHttp().getRequest<AuthenticatedRequest>();
  if (!userId) throw new ApiException("UNAUTHORIZED", "Sign in to continue");
  return userId;
}
