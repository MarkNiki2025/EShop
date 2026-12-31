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
  CHAOS_ENABLED: chaosEnvShape.CHAOS_ENABLED,
  DOCKER_PROXY_URL: z.url().optional(),
  GATEWAY_URL: z.url(),
  ORDERS_URL: z.url(),
  INVENTORY_URL: z.url(),
  PAYMENTS_URL: z.url(),
  NOTIFICATIONS_URL: z.url(),
  PROMETHEUS_URL: z.url(),
});

export type Env = z.infer<typeof envSchema>;
