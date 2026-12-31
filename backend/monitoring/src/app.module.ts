import {
  ApiExceptionFilter,
  BackendInfraModule,
} from "@eshop/shared/backend-infra";
import {
  ChaosModule,
  KafkaClientModule,
  KafkaHealth,
  OutboxModule,
} from "@eshop/shared/kafka";
import { type DynamicModule, Module, ValidationPipe } from "@nestjs/common";
import { APP_FILTER, APP_PIPE } from "@nestjs/core";
import { ChaosApiModule } from "@/api/chaos/chaos-api.module.js";
import { DeadLettersModule } from "@/api/dead-letters/dead-letters.module.js";
import { EventsModule } from "@/api/events/events.module.js";
import { OrdersModule } from "@/api/orders/orders.module.js";
import { ServicesModule } from "@/api/services/services.module.js";
import { TopicsModule } from "@/api/topics/topics.module.js";
import type { Env } from "@/infra/config/env.js";
import { PrismaModule } from "@/infra/prisma/prisma.module.js";
import { PrismaService } from "@/infra/prisma/prisma.service.js";
import { KafkaMetricsModule } from "@/internal/kafka-metrics/kafka-metrics.module.js";
import { KafkaReaderModule } from "@/internal/kafka-reader/kafka-reader.module.js";
import { LokiModule } from "@/internal/loki/loki.module.js";
import { PrometheusModule } from "@/internal/prometheus/prometheus.module.js";
import { ServiceContainersModule } from "@/internal/service-containers/service-containers.module.js";

@Module({})
export class AppModule {
  static forRoot(env: Env): DynamicModule {
    return {
      module: AppModule,
      imports: [
        BackendInfraModule.forRoot("monitoring", {
          lokiUrl: env.LOKI_URL,
          database: PrismaService,
          kafka: KafkaHealth,
        }),
        PrismaModule.forRoot(env.DATABASE_URL),
        KafkaClientModule.forRoot({
          service: "monitoring",
          brokers: env.KAFKA_BROKERS,
        }),
        ChaosModule.forRoot({
          isEnabled: env.CHAOS_ENABLED,
          monitoringUrl: `http://localhost:${env.PORT}`,
        }),
        OutboxModule.forRoot(PrismaService),
        ServiceContainersModule.forRoot(env.DOCKER_PROXY_URL),
        ChaosApiModule,
        PrometheusModule.forRoot(env.PROMETHEUS_URL),
        LokiModule.forRoot(env.LOKI_URL),
        KafkaReaderModule,
        KafkaMetricsModule,
        EventsModule,
        OrdersModule,
        TopicsModule,
        DeadLettersModule,
        ServicesModule.forRoot({
          gateway: env.GATEWAY_URL,
          orders: env.ORDERS_URL,
          inventory: env.INVENTORY_URL,
          payments: env.PAYMENTS_URL,
          notifications: env.NOTIFICATIONS_URL,
          monitoring: `http://localhost:${env.PORT}`,
        }),
      ],
      providers: [
        { provide: APP_FILTER, useClass: ApiExceptionFilter },
        {
          provide: APP_PIPE,
          useFactory: () =>
            new ValidationPipe({ whitelist: true, transform: true }),
        },
      ],
    };
  }
}
