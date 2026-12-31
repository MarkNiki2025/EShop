import { parseEnv } from "@eshop/shared/backend-infra";
import { createKafkaClient } from "@eshop/shared/kafka";
import { envSchema } from "@/infra/config/env.js";
import { PrismaService } from "@/infra/prisma/prisma.service.js";
import { READER_GROUP } from "@/internal/kafka-reader/kafka-reader.service.js";

const env = parseEnv(
  envSchema.pick({ DATABASE_URL: true, KAFKA_BROKERS: true }),
  process.env,
);
const prisma = new PrismaService(env.DATABASE_URL);
const admin = createKafkaClient(
  "monitoring-rebuild",
  env.KAFKA_BROKERS,
).admin();

await admin.connect();
try {
  await forgetReadPosition();
  await prisma.$executeRaw`TRUNCATE "kafka_messages", "dead_letters" RESTART IDENTITY`;
} finally {
  await admin.disconnect();
  await prisma.$disconnect();
}

async function forgetReadPosition(): Promise<void> {
  const { groups } = await admin.listGroups();
  if (!groups.some(({ groupId }) => groupId === READER_GROUP)) return;
  try {
    await admin.deleteGroups([READER_GROUP]);
  } catch (error) {
    throw new Error("Stop the monitoring service before the rebuild", {
      cause: error,
    });
  }
}
