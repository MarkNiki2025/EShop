import { portSchema } from "@eshop/shared/backend-infra";
import { z } from "zod";

export const envSchema = z.object({
  PORT: portSchema,
});
