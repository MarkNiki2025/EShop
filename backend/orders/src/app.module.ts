import { BackendInfraModule } from "@eshop/shared/backend-infra";
import { KafkaHealth, KafkaModule } from "@eshop/shared/kafka";
import { type DynamicModule, Module } from "@nestjs/common";
import { OrdersModule } from "@/api/orders/orders.module.js";
import { ProductCopyModule } from "@/api/products/product-copy.module.js";
import type { Env } from "@/infra/config/env.js";
import { PrismaModule } from "@/infra/prisma/prisma.module.js";
import { PrismaService } from "@/infra/prisma/prisma.service.js";
import { OutboxModule } from "@/outbox/outbox.module.js";

@Module({})
export class AppModule {
  static forRoot(env: Env): DynamicModule {
    return {
      module: AppModule,
      imports: [
        ProductCopyModule,
        OrdersModule,
        BackendInfraModule.forRoot("orders", {
          database: PrismaService,
          kafka: KafkaHealth,
        }),
        PrismaModule.forRoot(env.DATABASE_URL),
        KafkaModule.forRoot({
          service: "orders",
          brokers: env.KAFKA_BROKERS,
          database: PrismaService,
        }),
        OutboxModule,
      ],
    };
  }
}
