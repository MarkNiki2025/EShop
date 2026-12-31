import type { ExecutionContext } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { describe, expect, it } from "vitest";
import { OPS_ACCESS_COOKIE } from "@/common/auth-cookies.js";
import { OperatorGuard } from "@/common/guards/operator.guard.js";
import type { PrismaService } from "@/infra/prisma/prisma.service.js";

const jwt = new JwtService({ secret: "test_secret_of_at_least_32_characters" });
const operatorId = "operator-id";

const prisma = {
  user: {
    findUnique: async ({ where }: { where: { id: string; role: string } }) =>
      where.id === operatorId && where.role === "operator" ? where : null,
  },
} as unknown as PrismaService;

const guard = new OperatorGuard(prisma, jwt);

const createContext = (cookies: Record<string, string>): ExecutionContext =>
  ({
    switchToHttp: () => ({ getRequest: () => ({ cookies }) }),
  }) as unknown as ExecutionContext;

const signFor = (userId: string): Promise<string> =>
  jwt.signAsync({}, { subject: userId });

describe("OperatorGuard", () => {
  it("lets an operator in", async () => {
    const context = createContext({
      [OPS_ACCESS_COOKIE]: await signFor(operatorId),
    });

    await expect(guard.canActivate(context)).resolves.toBe(true);
  });

  it("rejects the valid token of a customer", async () => {
    const context = createContext({
      [OPS_ACCESS_COOKIE]: await signFor("customer-id"),
    });

    await expect(guard.canActivate(context)).rejects.toThrow(
      "Sign in to continue",
    );
  });

  it("rejects a request without the operator cookie", async () => {
    await expect(guard.canActivate(createContext({}))).rejects.toThrow(
      "Sign in to continue",
    );
  });
});
