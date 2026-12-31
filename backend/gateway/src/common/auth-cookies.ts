import { Injectable } from "@nestjs/common";
import type { CookieOptions, Response } from "express";

export const ACCESS_COOKIE = "accessToken";
export const REFRESH_COOKIE = "refreshToken";
export const OPS_ACCESS_COOKIE = "opsAccessToken";
export const OPS_REFRESH_COOKIE = "opsRefreshToken";
export const SESSION_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000;

interface CookieNames {
  access: string;
  refresh: string;
  refreshPath: string;
}

const CUSTOMER_COOKIES: CookieNames = {
  access: ACCESS_COOKIE,
  refresh: REFRESH_COOKIE,
  refreshPath: "/auth",
};

const OPERATOR_COOKIES: CookieNames = {
  access: OPS_ACCESS_COOKIE,
  refresh: OPS_REFRESH_COOKIE,
  refreshPath: "/ops/auth",
};

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

@Injectable()
export class AuthCookies {
  private readonly options: CookieOptions;

  constructor(
    siteUrl: string,
    private readonly names: CookieNames = CUSTOMER_COOKIES,
  ) {
    this.options = {
      httpOnly: true,
      sameSite: "strict",
      secure: new URL(siteUrl).protocol === "https:",
    };
  }

  set(response: Response, { accessToken, refreshToken }: AuthTokens): void {
    const options = { ...this.options, maxAge: SESSION_LIFETIME_MS };
    response.cookie(this.names.access, accessToken, options);
    response.cookie(this.names.refresh, refreshToken, {
      ...options,
      path: this.names.refreshPath,
    });
  }

  clear(response: Response): void {
    response.clearCookie(this.names.access, this.options);
    response.clearCookie(this.names.refresh, {
      ...this.options,
      path: this.names.refreshPath,
    });
  }
}

@Injectable()
export class OperatorCookies extends AuthCookies {
  constructor(consoleUrl: string) {
    super(consoleUrl, OPERATOR_COOKIES);
  }
}
