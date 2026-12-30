import { randomUUID } from "node:crypto";
import type {
  Customer,
  LoginRequest,
  RegisterRequest,
} from "@eshop/shared/contracts";
import { Injectable } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { hash, verify } from "argon2";
import type { AuthTokens } from "@/common/auth-cookies.js";
import { ApiException } from "@/common/filters/api.exception.js";
import { Prisma, type User } from "@/generated/prisma/client.js";
import { PrismaService } from "@/infra/prisma/prisma.service.js";
import { RefreshTokensService } from "./refresh-tokens.service.js";

const UNIQUE_VIOLATION = "P2002";

export interface SignIn {
  customer: Customer;
  tokens: AuthTokens;
}

@Injectable()
export class AuthService {
  private readonly unknownUserHash = hash(randomUUID());

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly refreshTokens: RefreshTokensService,
  ) {}

  async register({ password, ...customer }: RegisterRequest): Promise<SignIn> {
    const passwordHash = await hash(password);
    const user = await this.createUser({ ...customer, passwordHash });
    return this.signIn(user);
  }

  async login({ email, password }: LoginRequest): Promise<SignIn> {
    const user = await this.prisma.user.findUnique({ where: { email } });
    const passwordHash = user?.passwordHash ?? (await this.unknownUserHash);
    const isPasswordValid = await verify(passwordHash, password);
    if (!user || !isPasswordValid) {
      throw new ApiException("INVALID_CREDENTIALS", "Wrong email or password");
    }
    return this.signIn(user);
  }

  async refresh(refreshToken: string): Promise<AuthTokens | null> {
    const renewed = await this.refreshTokens.renew(refreshToken);
    if (!renewed) return null;
    return {
      accessToken: await this.createAccessToken(renewed.userId),
      refreshToken: renewed.refreshToken,
    };
  }

  async logout(refreshToken: string): Promise<void> {
    await this.refreshTokens.endSession(refreshToken);
  }

  private async createUser(data: Prisma.UserCreateInput): Promise<User> {
    try {
      return await this.prisma.user.create({ data });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === UNIQUE_VIOLATION
      ) {
        throw new ApiException("EMAIL_TAKEN", "This email is already used");
      }
      throw error;
    }
  }

  private async signIn(user: User): Promise<SignIn> {
    const { id, name, email, phone, address } = user;
    return {
      customer: { name, email, phone, address },
      tokens: {
        accessToken: await this.createAccessToken(id),
        refreshToken: await this.refreshTokens.startSession(id),
      },
    };
  }

  private async createAccessToken(userId: string): Promise<string> {
    return this.jwt.signAsync({}, { subject: userId });
  }
}
