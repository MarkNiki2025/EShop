import { randomUUID } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { DynamicModule } from "@nestjs/common";
import { LoggerModule } from "nestjs-pino";
import z from "zod";
import { getEventLogFields } from "@/kafka/event/event-context.js";

const CORRELATION_HEADER = "x-correlation-id";
const correlationIdSchema = z
  .string()
  .regex(/^[\w.-]{1,128}$/)
  .catch(() => randomUUID());
const SILENT_PATHS = ["/health", "/ready", "/metrics"];

function resolveCorrelationId(
  req: IncomingMessage,
  res: ServerResponse,
): string {
  const received = req.headers[CORRELATION_HEADER];
  const id = correlationIdSchema.parse(received);
  res.setHeader(CORRELATION_HEADER, id);
  return id;
}

export function createLoggerModule(service: string): DynamicModule {
  return LoggerModule.forRoot({
    pinoHttp: {
      base: { service },
      mixin: getEventLogFields,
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
