import { type DynamicModule, Module } from "@nestjs/common";
import { type StripeOptions, StripeService } from "./stripe.service.js";

@Module({})
export class StripeModule {
  static forRoot(options: StripeOptions): DynamicModule {
    return {
      module: StripeModule,
      global: true,
      providers: [
        {
          provide: StripeService,
          useFactory: () => new StripeService(options),
        },
      ],
      exports: [StripeService],
    };
  }
}
