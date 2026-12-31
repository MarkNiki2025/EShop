import { randomUUID } from "node:crypto";
import type { LoginRequest } from "@eshop/shared/contracts";
import { Injectable } from "@nestjs/common";
import { hash, verify } from "argon2";
import type { User } from "@/generated/prisma/client.js";
import { PrismaService } from "@/infra/prisma/prisma.service.js";

@Injectable()
export class CredentialsService {
  private readonly unknownUserHash = hash(randomUUID());

  constructor(private readonly prisma: PrismaService) {}

  async findUser({ email, password }: LoginRequest): Promise<User | null> {
    const user = await this.prisma.user.findUnique({ where: { email } });
    const passwordHash = user?.passwordHash ?? (await this.unknownUserHash);
    const isPasswordValid = await verify(passwordHash, password);
    return isPasswordValid ? user : null;
  }
}
