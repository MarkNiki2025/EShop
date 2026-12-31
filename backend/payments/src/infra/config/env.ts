import {
  chaosEnvShape,
  databaseUrlSchema,
  kafkaBrokersSchema,
  portSchema,
} from "@eshop/shared/backend-infra";
import { z } from "zod";

export const envSchema = z.object({
  PORT: portSchema,
  DATABASE_URL: databaseUrlSchema,
  KAFKA_BROKERS: kafkaBrokersSchema,
  LOKI_URL: z.url(),
  ...chaosEnvShape,
  STRIPE_SECRET_KEY: z.string().regex(/^(sk|rk)_test_/),
  STRIPE_WEBHOOK_SECRET: z.string().startsWith("whsec_"),
  STOREFRONT_URL: z.url(),
});

export type Env = z.infer<typeof envSchema>;
