import { type DynamicModule, Module, ValidationPipe } from "@nestjs/common";
import { APP_FILTER, APP_GUARD, APP_PIPE } from "@nestjs/core";
import { JwtModule } from "@nestjs/jwt";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { AuthCookies, OperatorCookies } from "./auth-cookies.js";
import { ApiExceptionFilter } from "./filters/api-exception.filter.js";
import { DEFAULT_LIMIT } from "./rate-limits.js";

const ACCESS_TOKEN_LIFETIME = "15m";

export interface CommonOptions {
  jwtSecret: string;
  storefrontUrl: string;
  consoleUrl: string;
}

@Module({})
export class CommonModule {
  static forRoot({
    jwtSecret,
    storefrontUrl,
    consoleUrl,
  }: CommonOptions): DynamicModule {
    return {
      module: CommonModule,
      global: true,
      imports: [
        JwtModule.register({
          secret: jwtSecret,
          signOptions: { algorithm: "HS256", expiresIn: ACCESS_TOKEN_LIFETIME },
          verifyOptions: { algorithms: ["HS256"] },
        }),
        ThrottlerModule.forRoot([DEFAULT_LIMIT]),
      ],
      providers: [
        {
          provide: AuthCookies,
          useFactory: () => new AuthCookies(storefrontUrl),
        },
        {
          provide: OperatorCookies,
          useFactory: () => new OperatorCookies(consoleUrl),
        },
        { provide: APP_GUARD, useClass: ThrottlerGuard },
        { provide: APP_FILTER, useClass: ApiExceptionFilter },
        {
          provide: APP_PIPE,
          useFactory: () =>
            new ValidationPipe({ whitelist: true, transform: true }),
        },
      ],
      exports: [AuthCookies, OperatorCookies, JwtModule],
    };
  }
}
