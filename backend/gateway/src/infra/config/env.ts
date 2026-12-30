import {
  databaseUrlSchema,
  kafkaBrokersSchema,
  portSchema,
} from "@eshop/shared/backend-infra";
import { z } from "zod";

export const envSchema = z.object({
  PORT: portSchema,
  DATABASE_URL: databaseUrlSchema,
  KAFKA_BROKERS: kafkaBrokersSchema,
  STOREFRONT_URL: z.url(),
});

export type Env = z.infer<typeof envSchema>;
