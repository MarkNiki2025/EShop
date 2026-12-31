import { ServerResponse } from "node:http";
import type { ApiError } from "@eshop/shared/contracts";
import { HttpStatus, Logger } from "@nestjs/common";
import type { NextFunction, Request, Response } from "express";
import {
  createProxyMiddleware,
  fixRequestBody,
  type RequestHandler,
} from "http-proxy-middleware";

export class OpsMonitoringService {
  private readonly logger = new Logger(OpsMonitoringService.name);
  private readonly proxy: RequestHandler<Request, Response>;

  constructor(monitoringUrl: string) {
    this.proxy = createProxyMiddleware<Request, Response>({
      target: monitoringUrl,
      pathRewrite: { "^/ops": "" },
      on: {
        proxyReq: (proxyRequest, request) => {
          proxyRequest.removeHeader("cookie");
          proxyRequest.setHeader("x-correlation-id", readRequestId(request));
          fixRequestBody(proxyRequest, request);
        },
        error: (error, request, response) => {
          this.logger.error({ err: error }, "Monitoring did not answer");
          if (response instanceof ServerResponse) {
            this.sendUnavailable(response, readRequestId(request));
          }
        },
      },
    });
  }

  async forward(
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> {
    await this.proxy(request, response, next);
  }

  private sendUnavailable(
    response: ServerResponse,
    correlationId: string,
  ): void {
    if (response.headersSent) {
      response.end();
      return;
    }
    const body: ApiError = {
      code: "INTERNAL_ERROR",
      message: "Monitoring is not available",
      correlationId,
    };
    response.writeHead(HttpStatus.SERVICE_UNAVAILABLE, {
      "Content-Type": "application/json",
    });
    response.end(JSON.stringify(body));
  }
}

function readRequestId(request: Request & { id?: unknown }): string {
  return String(request.id);
}
