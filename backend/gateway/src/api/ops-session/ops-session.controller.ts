import type { Operator } from "@eshop/shared/contracts";
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UseGuards,
} from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import type { Request, Response } from "express";
import { OPS_REFRESH_COOKIE, OperatorCookies } from "@/common/auth-cookies.js";
import { CurrentUserId } from "@/common/decorators/current-user.decorator.js";
import { LoginDto } from "@/common/dto/login.dto.js";
import { ApiException } from "@/common/filters/api.exception.js";
import { OperatorGuard } from "@/common/guards/operator.guard.js";
import { SIGN_IN_LIMIT } from "@/common/rate-limits.js";
import { OpsSessionService } from "./ops-session.service.js";

@Controller("ops")
export class OpsSessionController {
  constructor(
    private readonly session: OpsSessionService,
    private readonly cookies: OperatorCookies,
  ) {}

  @Post("auth/login")
  @HttpCode(HttpStatus.OK)
  @Throttle(SIGN_IN_LIMIT)
  async login(
    @Body() body: LoginDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<Operator> {
    const { operator, tokens } = await this.session.login(body);
    this.cookies.set(response, tokens);
    return operator;
  }

  @Post("auth/refresh")
  @HttpCode(HttpStatus.NO_CONTENT)
  async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    const tokens = await this.session.refresh(this.readRefreshToken(request));
    if (!tokens) {
      this.cookies.clear(response);
      throw new ApiException("UNAUTHORIZED", "Session has ended");
    }
    this.cookies.set(response, tokens);
  }

  @Post("auth/logout")
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    await this.session.logout(this.readRefreshToken(request));
    this.cookies.clear(response);
  }

  @Get("profile")
  @UseGuards(OperatorGuard)
  async getProfile(@CurrentUserId() userId: string): Promise<Operator> {
    return this.session.getProfile(userId);
  }

  private readRefreshToken(request: Request): string {
    return String(request.cookies[OPS_REFRESH_COOKIE] ?? "");
  }
}
