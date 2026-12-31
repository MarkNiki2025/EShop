import type {
  Customer,
  LoginRequest,
  RegisterRequest,
} from "@eshop/shared/contracts";
import { Injectable } from "@nestjs/common";
import { hash } from "argon2";
import type { AuthTokens } from "@/common/auth-cookies.js";
import { ApiException } from "@/common/filters/api.exception.js";
import type { Prisma, User } from "@/generated/prisma/client.js";
import { PrismaService } from "@/infra/prisma/prisma.service.js";
import { isUniqueViolation } from "@/infra/prisma/unique-violation.js";
import { CredentialsService } from "@/internal/credentials/credentials.service.js";
import { SessionsService } from "@/internal/sessions/sessions.service.js";

export interface SignIn {
  customer: Customer;
  tokens: AuthTokens;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly credentials: CredentialsService,
    private readonly sessions: SessionsService,
  ) {}

  async register({ password, ...customer }: RegisterRequest): Promise<SignIn> {
    const passwordHash = await hash(password);
    const user = await this.createUser({ ...customer, passwordHash });
    return this.signIn(user);
  }

  async login({ email, password }: LoginRequest): Promise<SignIn> {
    const user = await this.credentials.findUser({ email, password });
    if (!user) {
      throw new ApiException("INVALID_CREDENTIALS", "Wrong email or password");
    }
    return this.signIn(user);
  }

  async refresh(refreshToken: string): Promise<AuthTokens | null> {
    return this.sessions.renew(refreshToken);
  }

  async logout(refreshToken: string): Promise<void> {
    await this.sessions.end(refreshToken);
  }

  private async createUser(data: Prisma.UserCreateInput): Promise<User> {
    try {
      return await this.prisma.user.create({ data });
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ApiException("EMAIL_TAKEN", "This email is already used");
      }
      throw error;
    }
  }

  private async signIn(user: User): Promise<SignIn> {
    const { id, name, email, phone, address } = user;
    return {
      customer: { name, email, phone, address },
      tokens: await this.sessions.start(id),
    };
  }
}
