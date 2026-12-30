import type { Customer } from "@eshop/shared/contracts";
import { Injectable } from "@nestjs/common";
import { ApiException } from "@/common/filters/api.exception.js";
import { PrismaService } from "@/infra/prisma/prisma.service.js";

@Injectable()
export class ProfileService {
  constructor(private readonly prisma: PrismaService) {}

  async getProfile(userId: string): Promise<Customer> {
    const customer = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { name: true, email: true, phone: true, address: true },
    });
    if (!customer) throw new ApiException("UNAUTHORIZED", "User is not found");
    return customer;
  }
}
