import {
  chaosEnvShape,
  databaseUrlSchema,
  kafkaBrokersSchema,
  portSchema,
} from "@eshop/shared/backend-infra";
import { z } from "zod";

const optionalSetting = z
  .string()
  .optional()
  .transform((value) => value || undefined);

export const envSchema = z.object({
  PORT: portSchema,
  DATABASE_URL: databaseUrlSchema,
  KAFKA_BROKERS: kafkaBrokersSchema,
  LOKI_URL: z.url(),
  ...chaosEnvShape,
  SHOP_EMAIL: z.email(),
  SMTP_USER: optionalSetting,
  SMTP_PASS: optionalSetting,
});

export type Env = z.infer<typeof envSchema>;
