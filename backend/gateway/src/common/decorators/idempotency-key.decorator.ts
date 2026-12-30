import { IDEMPOTENCY_KEY_HEADER } from "@eshop/shared/contracts";
import { createParamDecorator, type ExecutionContext } from "@nestjs/common";
import type { Request } from "express";
import { ApiException } from "@/common/filters/api.exception.js";

const KEY_FORMAT = /^[\w-]{1,100}$/;

export const IdempotencyKey = createParamDecorator(
  (_data: unknown, context: ExecutionContext): string => {
    const request = context.switchToHttp().getRequest<Request>();
    const key = request.header(IDEMPOTENCY_KEY_HEADER);
    if (!key || !KEY_FORMAT.test(key)) {
      throw new ApiException(
        "VALIDATION_ERROR",
        `${IDEMPOTENCY_KEY_HEADER} header is required`,
      );
    }
    return key;
  },
);
