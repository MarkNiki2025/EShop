import type { ApiErrorCode } from "@eshop/shared/contracts";
import { HttpException, HttpStatus } from "@nestjs/common";

const statusByCode: Record<ApiErrorCode, HttpStatus> = {
  VALIDATION_ERROR: HttpStatus.BAD_REQUEST,
  UNAUTHORIZED: HttpStatus.UNAUTHORIZED,
  INVALID_CREDENTIALS: HttpStatus.UNAUTHORIZED,
  EMAIL_TAKEN: HttpStatus.CONFLICT,
  NOT_FOUND: HttpStatus.NOT_FOUND,
  RATE_LIMITED: HttpStatus.TOO_MANY_REQUESTS,
  INTERNAL_ERROR: HttpStatus.INTERNAL_SERVER_ERROR,
};

export class ApiException extends HttpException {
  constructor(
    readonly code: ApiErrorCode,
    message: string,
  ) {
    super(message, statusByCode[code]);
  }
}
