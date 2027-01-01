import {
  chaosEnvShape,
  databaseUrlSchema,
  kafkaBrokersSchema,
  portSchema,
} from "@eshop/shared/backend-infra";
import { z } from "zod";

const optionalUrl = z
  .union([z.literal(""), z.url()])
  .optional()
  .transform((value) => value || undefined);

export const envSchema = z.object({
  PORT: portSchema,
  DATABASE_URL: databaseUrlSchema,
  KAFKA_BROKERS: kafkaBrokersSchema,
  LOKI_URL: z.url(),
  ...chaosEnvShape,
  STOREFRONT_URL: z.url(),
  CONSOLE_URL: z.url(),
  JWT_ACCESS_SECRET: z.string().min(32),
  S3_BUCKET: z.string().min(1),
  AWS_REGION: z.string().min(1),
  AWS_ACCESS_KEY_ID: z.string().min(1),
  AWS_SECRET_ACCESS_KEY: z.string().min(1),
  S3_ENDPOINT: optionalUrl,
});

export type Env = z.infer<typeof envSchema>;
