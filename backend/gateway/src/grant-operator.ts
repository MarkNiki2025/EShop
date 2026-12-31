import { databaseUrlSchema, parseEnv } from "@eshop/shared/backend-infra";
import { z } from "zod";
import { PrismaService } from "@/infra/prisma/prisma.service.js";

const env = parseEnv(
  z.object({ DATABASE_URL: databaseUrlSchema }),
  process.env,
);
const email = readEmail(process.argv[2]);
const prisma = new PrismaService(env.DATABASE_URL);

try {
  await grantOperatorRole(email);
} finally {
  await prisma.$disconnect();
}

function readEmail(argument: string | undefined): string {
  const parsed = z.email().safeParse(argument?.trim().toLowerCase());
  if (!parsed.success) {
    throw new Error("Pass the email of a registered user");
  }
  return parsed.data;
}

async function grantOperatorRole(userEmail: string): Promise<void> {
  const { count } = await prisma.user.updateMany({
    where: { email: userEmail },
    data: { role: "operator" },
  });
  if (count === 0) {
    throw new Error("No registered user has this email");
  }
  process.stdout.write("The operator role is granted\n");
}
