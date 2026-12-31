import { z } from "zod";
import { toStorableText } from "@/internal/kafka-messages/kafka-message.domain.js";

export const UNKNOWN_ERROR = "The error has no description";
export const UNKNOWN_GROUP = "unknown";

type HeaderValue = Buffer | string;

export type MessageHeaders = Record<
  string,
  HeaderValue | HeaderValue[] | undefined
>;

export interface Failure {
  partition: number;
  offset: bigint;
  consumerGroup: string;
  error: string;
  attempts: number;
  failedAt: Date;
}

interface DeadLetterSource {
  partition: number;
  offset: string;
  timestamp: string;
  headers?: MessageHeaders;
}

const textSchema = z.string().trim().min(1).transform(toStorableText);
const numberSchema = z
  .string()
  .regex(/^\d{1,9}$/)
  .transform(Number);
const offsetSchema = z
  .string()
  .regex(/^\d{1,18}$/)
  .transform(BigInt);
const dateSchema = z.iso.datetime().transform((text) => new Date(text));

export function readFailure({
  partition,
  offset,
  timestamp,
  headers = {},
}: DeadLetterSource): Failure {
  const read = <Value>(
    name: string,
    schema: z.ZodType<Value>,
    fallback: Value,
  ): Value => {
    const result = schema.safeParse(toText(headers[name]));
    return result.success ? result.data : fallback;
  };

  return {
    partition: read("original-partition", numberSchema, partition),
    offset: read("original-offset", offsetSchema, BigInt(offset)),
    consumerGroup: read("consumer-group", textSchema, UNKNOWN_GROUP),
    error: read("error", textSchema, UNKNOWN_ERROR),
    attempts: read("attempts", numberSchema.pipe(z.int().positive()), 1),
    failedAt: read("failed-at", dateSchema, new Date(Number(timestamp))),
  };
}

function toText(
  value: HeaderValue | HeaderValue[] | undefined,
): string | undefined {
  const first = Array.isArray(value) ? value[0] : value;
  return first?.toString();
}
