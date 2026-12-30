import type { Customer } from "@eshop/shared/contracts";
import { Controller, Get, UseGuards } from "@nestjs/common";
import { CurrentUserId } from "@/common/decorators/current-user.decorator.js";
import { AccessTokenGuard } from "@/common/guards/access-token.guard.js";
import { ProfileService } from "./profile.service.js";

@Controller("profile")
@UseGuards(AccessTokenGuard)
export class ProfileController {
  constructor(private readonly profile: ProfileService) {}

  @Get()
  async getProfile(@CurrentUserId() userId: string): Promise<Customer> {
    return this.profile.getProfile(userId);
  }
}
