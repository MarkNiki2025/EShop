import type { ApiError, ApiErrorCode } from "@eshop/shared/contracts";
import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from "@nestjs/common";
import type { Request, Response } from "express";
import { ApiException } from "./api.exception.js";

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);

  catch(error: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const response = http.getResponse<Response>();
    const status =
      error instanceof HttpException
        ? error.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;
    if (status >= HttpStatus.INTERNAL_SERVER_ERROR) {
      this.logger.error({ err: error }, "Request failed");
    }
    if (response.headersSent) {
      response.end();
      return;
    }

    const body: ApiError = {
      code: this.getCode(error, status),
      message: this.getMessage(error),
      correlationId: String(http.getRequest<Request & { id: unknown }>().id),
    };
    response.status(status).json(body);
  }

  private getCode(error: unknown, status: number): ApiErrorCode {
    if (error instanceof ApiException) return error.code;
    if (status >= HttpStatus.INTERNAL_SERVER_ERROR) return "INTERNAL_ERROR";
    if (status === HttpStatus.UNAUTHORIZED) return "UNAUTHORIZED";
    if (status === HttpStatus.NOT_FOUND) return "NOT_FOUND";
    if (status === HttpStatus.TOO_MANY_REQUESTS) return "RATE_LIMITED";
    return "VALIDATION_ERROR";
  }

  private getMessage(error: unknown): string {
    if (!(error instanceof HttpException)) return "Internal server error";
    const details = error.getResponse();
    if (typeof details === "object" && "message" in details) {
      return [details.message].flat().join("; ");
    }
    return error.message;
  }
}
