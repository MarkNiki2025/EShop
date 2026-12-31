import { BackendInfraModule } from "@eshop/shared/backend-infra";
import { KafkaHealth, KafkaModule, OutboxModule } from "@eshop/shared/kafka";
import { type DynamicModule, Module } from "@nestjs/common";
import { PaymentsModule } from "@/api/payments/payments.module.js";
import type { Env } from "@/infra/config/env.js";
import { PrismaModule } from "@/infra/prisma/prisma.module.js";
import { PrismaService } from "@/infra/prisma/prisma.service.js";
import { StripeModule } from "@/infra/stripe/stripe.module.js";

@Module({})
export class AppModule {
  static forRoot(env: Env): DynamicModule {
    return {
      module: AppModule,
      imports: [
        OutboxModule.forRoot(PrismaService),
        StripeModule.forRoot({
          secretKey: env.STRIPE_SECRET_KEY,
          webhookSecret: env.STRIPE_WEBHOOK_SECRET,
          storefrontUrl: env.STOREFRONT_URL,
        }),
        PaymentsModule,
        BackendInfraModule.forRoot("payments", {
          lokiUrl: env.LOKI_URL,
          database: PrismaService,
          kafka: KafkaHealth,
        }),
        PrismaModule.forRoot(env.DATABASE_URL),
        KafkaModule.forRoot({
          service: "payments",
          brokers: env.KAFKA_BROKERS,
          database: PrismaService,
        }),
      ],
    };
  }
}
