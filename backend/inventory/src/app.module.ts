import { BackendInfraModule } from "@eshop/shared/backend-infra";
import {
  ChaosModule,
  KafkaHealth,
  KafkaModule,
  OutboxModule,
} from "@eshop/shared/kafka";
import { type DynamicModule, Module } from "@nestjs/common";
import type { Env } from "@/infra/config/env.js";
import { PrismaModule } from "@/infra/prisma/prisma.module.js";
import { PrismaService } from "@/infra/prisma/prisma.service.js";
import { ProductsModule } from "@/internal/products/products.module.js";
import { ScenarioProductsModule } from "@/internal/scenario-products/scenario-products.module.js";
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
        ChaosModule.forRoot({
          isEnabled: env.CHAOS_ENABLED,
          monitoringUrl: env.MONITORING_URL,
        }),
        OutboxModule.forRoot(PrismaService),
        StockModule,
        ProductsModule,
        ScenarioProductsModule,
      ],
    };
  }
}
