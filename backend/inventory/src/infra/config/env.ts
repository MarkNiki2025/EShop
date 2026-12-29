import { databaseUrlSchema, portSchema } from "@eshop/shared/backend-infra";
import { z } from "zod";

export const envSchema = z.object({
  PORT: portSchema,
  DATABASE_URL: databaseUrlSchema,
});

export type Env = z.infer<typeof envSchema>;
