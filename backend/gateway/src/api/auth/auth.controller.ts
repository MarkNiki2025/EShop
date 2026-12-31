import type { Customer } from "@eshop/shared/contracts";
import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
} from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import type { Request, Response } from "express";
import { AuthCookies, REFRESH_COOKIE } from "@/common/auth-cookies.js";
import { LoginDto } from "@/common/dto/login.dto.js";
import { ApiException } from "@/common/filters/api.exception.js";
import { SIGN_IN_LIMIT } from "@/common/rate-limits.js";
import { AuthService, type SignIn } from "./auth.service.js";
import { RegisterDto } from "./dto/register.dto.js";

@Controller("auth")
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly cookies: AuthCookies,
  ) {}

  @Post("register")
  @Throttle(SIGN_IN_LIMIT)
  async register(
    @Body() body: RegisterDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<Customer> {
    return this.sendSignIn(response, await this.auth.register(body));
  }

  @Post("login")
  @HttpCode(HttpStatus.OK)
  @Throttle(SIGN_IN_LIMIT)
  async login(
    @Body() body: LoginDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<Customer> {
    return this.sendSignIn(response, await this.auth.login(body));
  }

  @Post("refresh")
  @HttpCode(HttpStatus.NO_CONTENT)
  async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    const tokens = await this.auth.refresh(this.readRefreshToken(request));
    if (!tokens) {
      this.cookies.clear(response);
      throw new ApiException("UNAUTHORIZED", "Session has ended");
    }
    this.cookies.set(response, tokens);
  }

  @Post("logout")
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    await this.auth.logout(this.readRefreshToken(request));
    this.cookies.clear(response);
  }

  private sendSignIn(
    response: Response,
    { customer, tokens }: SignIn,
  ): Customer {
    this.cookies.set(response, tokens);
    return customer;
  }

  private readRefreshToken(request: Request): string {
    return String(request.cookies[REFRESH_COOKIE] ?? "");
  }
}
