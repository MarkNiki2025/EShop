import { createParamDecorator, type ExecutionContext } from "@nestjs/common";
import type { Request } from "express";
import { getUserId } from "./current-user.decorator.js";

export interface RequestSource {
  userId: string;
  correlationId: string;
}

export const RequestContext = createParamDecorator(
  (_data: unknown, context: ExecutionContext): RequestSource => {
    const { id } = context
      .switchToHttp()
      .getRequest<Request & { id: unknown }>();
    return { userId: getUserId(context), correlationId: String(id) };
  },
);
