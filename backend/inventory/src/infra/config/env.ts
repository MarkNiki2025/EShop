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
});

export type Env = z.infer<typeof envSchema>;
