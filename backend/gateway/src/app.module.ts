import { BackendInfraModule } from "@eshop/shared/backend-infra";
import {
  ChaosModule,
  KafkaHealth,
  KafkaModule,
  OutboxModule,
} from "@eshop/shared/kafka";
import { type DynamicModule, Module } from "@nestjs/common";
import { AuthModule } from "@/api/auth/auth.module.js";
import { LiveUpdatesModule } from "@/api/live-updates/live-updates.module.js";
import { OpsMonitoringModule } from "@/api/ops-monitoring/ops-monitoring.module.js";
import { OpsProductsModule } from "@/api/ops-products/ops-products.module.js";
import { OpsSessionModule } from "@/api/ops-session/ops-session.module.js";
import { OrdersModule } from "@/api/orders/orders.module.js";
import { ProductsModule } from "@/api/products/products.module.js";
import { ProfileModule } from "@/api/profile/profile.module.js";
import { CommonModule } from "@/common/common.module.js";
import type { Env } from "@/infra/config/env.js";
import { PrismaModule } from "@/infra/prisma/prisma.module.js";
import { PrismaService } from "@/infra/prisma/prisma.service.js";
import { S3Module } from "@/infra/s3/s3.module.js";
import { OrderStatusModule } from "@/internal/order-status/order-status.module.js";

@Module({})
export class AppModule {
  static forRoot(env: Env): DynamicModule {
    return {
      module: AppModule,
      imports: [
        BackendInfraModule.forRoot("gateway", {
          lokiUrl: env.LOKI_URL,
          database: PrismaService,
          kafka: KafkaHealth,
        }),
        PrismaModule.forRoot(env.DATABASE_URL),
        S3Module.forRoot({
          bucket: env.S3_BUCKET,
          region: env.AWS_REGION,
          accessKeyId: env.AWS_ACCESS_KEY_ID,
          secretAccessKey: env.AWS_SECRET_ACCESS_KEY,
          endpoint: env.S3_ENDPOINT,
        }),
        KafkaModule.forRoot({
          service: "gateway",
          brokers: env.KAFKA_BROKERS,
          database: PrismaService,
        }),
        CommonModule.forRoot({
          jwtSecret: env.JWT_ACCESS_SECRET,
          storefrontUrl: env.STOREFRONT_URL,
          consoleUrl: env.CONSOLE_URL,
        }),
        ChaosModule.forRoot({
          isEnabled: env.CHAOS_ENABLED,
          monitoringUrl: env.MONITORING_URL,
        }),
        OutboxModule.forRoot(PrismaService),
        ProductsModule,
        AuthModule,
        OpsSessionModule,
        OpsProductsModule,
        OpsMonitoringModule.forRoot(env.MONITORING_URL),
        ProfileModule,
        OrdersModule,
        OrderStatusModule,
        LiveUpdatesModule,
      ],
    };
  }
}
