import { existsSync } from "node:fs";
import { defineConfig } from "prisma/config";

const envFile = new URL(".env", import.meta.url);
if (existsSync(envFile)) process.loadEnvFile(envFile);

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { seed: "node dist/infra/prisma/seed.js" },
  datasource: { url: process.env.DATABASE_URL ?? "" },
});
