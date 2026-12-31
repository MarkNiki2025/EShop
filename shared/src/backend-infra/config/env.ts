import { z } from "zod";

export const portSchema = z
  .string({ error: "is required" })
  .regex(/^\d+$/, "must be a whole number")
  .transform(Number)
  .pipe(z.number().min(1).max(65535));

export function parseEnv<Schema extends z.ZodType>(
  schema: Schema,
  source: Record<string, string | undefined>,
): z.infer<Schema> {
  const result = schema.safeParse(source);
  if (!result.success) {
    const problems = result.error.issues.map(
      (issue) => `  ${issue.path.join(".")}: ${issue.message}`,
    );
    throw new Error(`Invalid environment variables:\n${problems.join("\n")}`);
  }
  return result.data;
}

export const kafkaBrokersSchema = z
  .string({ error: "is required" })
  .regex(/^[^\s,]+:\d+(,[^\s,]+:\d+)*$/, "must be host:port, comma separated")
  .transform((brokers) => brokers.split(","));

export const chaosEnvShape = {
  CHAOS_ENABLED: z.stringbool().default(false),
  MONITORING_URL: z.url().default("http://localhost:3005"),
};

export const databaseUrlSchema = z.url({
  protocol: /^postgresql$/,
  error: "must be a postgresql:// address",
});
