import { BackendInfraModule } from "@eshop/shared/backend-infra";
import { KafkaHealth, KafkaModule, OutboxModule } from "@eshop/shared/kafka";
import { type DynamicModule, Module } from "@nestjs/common";
import type { Env } from "@/infra/config/env.js";
import { PrismaModule } from "@/infra/prisma/prisma.module.js";
import { PrismaService } from "@/infra/prisma/prisma.service.js";
import { StockModule } from "@/internal/stock/stock.module.js";

@Module({})
export class AppModule {
  static forRoot(env: Env): DynamicModule {
    return {
      module: AppModule,
      imports: [
        BackendInfraModule.forRoot("inventory", {
          lokiUrl: env.LOKI_URL,
          database: PrismaService,
          kafka: KafkaHealth,
        }),
        PrismaModule.forRoot(env.DATABASE_URL),
        KafkaModule.forRoot({
          service: "inventory",
          brokers: env.KAFKA_BROKERS,
          database: PrismaService,
        }),
        OutboxModule.forRoot(PrismaService),
        StockModule,
      ],
    };
  }
}
