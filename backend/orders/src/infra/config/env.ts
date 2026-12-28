import { z } from "zod";

const envSchema = z.object({
  PORT: z
    .string({ error: "is required" })
    .regex(/^\d+$/, "must be a whole number")
    .transform(Number)
    .pipe(z.number().min(1).max(65535)),
});

export type Env = z.infer<typeof envSchema>;

/** Stops the service at startup, before it does any work with a missing or wrong setting. */
export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const problems = result.error.issues.map(
      (issue) => `  ${issue.path.join(".")}: ${issue.message}`,
    );
    throw new Error(`Invalid environment variables:\n${problems.join("\n")}`);
  }
  return result.data;
}
