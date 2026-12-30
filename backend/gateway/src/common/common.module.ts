import { type DynamicModule, Module, ValidationPipe } from "@nestjs/common";
import { APP_FILTER, APP_PIPE } from "@nestjs/core";
import { JwtModule } from "@nestjs/jwt";
import { ThrottlerModule } from "@nestjs/throttler";
import { AuthCookies } from "./auth-cookies.js";
import { ApiExceptionFilter } from "./filters/api-exception.filter.js";

const ACCESS_TOKEN_LIFETIME = "15m";
const SIGN_IN_LIMIT = { ttl: 60_000, limit: 10 };

export interface CommonOptions {
  jwtSecret: string;
  storefrontUrl: string;
}

@Module({})
export class CommonModule {
  static forRoot({ jwtSecret, storefrontUrl }: CommonOptions): DynamicModule {
    return {
      module: CommonModule,
      global: true,
      imports: [
        JwtModule.register({
          secret: jwtSecret,
          signOptions: { algorithm: "HS256", expiresIn: ACCESS_TOKEN_LIFETIME },
          verifyOptions: { algorithms: ["HS256"] },
        }),
        ThrottlerModule.forRoot([SIGN_IN_LIMIT]),
      ],
      providers: [
        {
          provide: AuthCookies,
          useFactory: () => new AuthCookies(storefrontUrl),
        },
        { provide: APP_FILTER, useClass: ApiExceptionFilter },
        {
          provide: APP_PIPE,
          useFactory: () =>
            new ValidationPipe({ whitelist: true, transform: true }),
        },
      ],
      exports: [AuthCookies, JwtModule, ThrottlerModule],
    };
  }
}
