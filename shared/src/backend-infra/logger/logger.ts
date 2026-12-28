import { randomUUID } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { DynamicModule } from "@nestjs/common";
import { LoggerModule } from "nestjs-pino";

const CORRELATION_HEADER = "x-correlation-id";
const SAFE_CORRELATION_ID = /^[\w.-]{1,128}$/;
const SILENT_PATHS = ["/health", "/metrics"];

function resolveCorrelationId(
  req: IncomingMessage,
  res: ServerResponse,
): string {
  const received = req.headers[CORRELATION_HEADER];
  const id =
    typeof received === "string" && SAFE_CORRELATION_ID.test(received)
      ? received
      : randomUUID();
  res.setHeader(CORRELATION_HEADER, id);
  return id;
}

export function createLoggerModule(service: string): DynamicModule {
  return LoggerModule.forRoot({
    pinoHttp: {
      base: { service },
      genReqId: resolveCorrelationId,
      quietReqLogger: true,
      customAttributeKeys: { reqId: "correlationId" },
      autoLogging: { ignore: (req) => SILENT_PATHS.includes(req.url ?? "") },
      serializers: {
        req: (req: { method: string; url: string }) => ({
          method: req.method,
          url: req.url,
        }),
        res: (res: { statusCode: number }) => ({ statusCode: res.statusCode }),
      },
    },
  });
}
