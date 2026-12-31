import { randomUUID } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { DynamicModule } from "@nestjs/common";
import { LoggerModule } from "nestjs-pino";
import type { TransportMultiOptions } from "pino";
import type { LokiOptions } from "pino-loki";
import z from "zod";
import { getEventLogFields } from "@/kafka/event/event-context.js";

const CORRELATION_HEADER = "x-correlation-id";
const correlationIdSchema = z
  .string()
  .regex(/^[\w.-]{1,128}$/)
  .catch(() => randomUUID());
const LOKI_BATCH_SECONDS = 2;
const LOKI_TIMEOUT_MS = 5_000;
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

function createLogTargets(
  service: string,
  lokiUrl: string,
): TransportMultiOptions {
  const lokiOptions: LokiOptions = {
    host: lokiUrl,
    labels: { app: "eshop", service },
    batching: { interval: LOKI_BATCH_SECONDS },
    timeout: LOKI_TIMEOUT_MS,
    silenceErrors: true,
  };
  return {
    targets: [
      { target: "pino/file", options: { destination: 1 } },
      { target: import.meta.resolve("pino-loki"), options: lokiOptions },
    ],
  };
}

export function createLoggerModule(
  service: string,
  lokiUrl: string,
): DynamicModule {
  return LoggerModule.forRoot({
    pinoHttp: {
      base: { service },
      transport: createLogTargets(service, lokiUrl),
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
