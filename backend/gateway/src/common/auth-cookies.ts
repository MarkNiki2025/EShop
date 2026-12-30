import { Injectable } from "@nestjs/common";
import type { CookieOptions, Response } from "express";

export const ACCESS_COOKIE = "accessToken";
export const REFRESH_COOKIE = "refreshToken";
export const SESSION_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000;

const REFRESH_PATH = "/auth";

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

@Injectable()
export class AuthCookies {
  private readonly options: CookieOptions;

  constructor(storefrontUrl: string) {
    this.options = {
      httpOnly: true,
      sameSite: "strict",
      secure: new URL(storefrontUrl).protocol === "https:",
    };
  }

  set(response: Response, { accessToken, refreshToken }: AuthTokens): void {
    const options = { ...this.options, maxAge: SESSION_LIFETIME_MS };
    response.cookie(ACCESS_COOKIE, accessToken, options);
    response.cookie(REFRESH_COOKIE, refreshToken, {
      ...options,
      path: REFRESH_PATH,
    });
  }

  clear(response: Response): void {
    response.clearCookie(ACCESS_COOKIE, this.options);
    response.clearCookie(REFRESH_COOKIE, {
      ...this.options,
      path: REFRESH_PATH,
    });
  }
}
