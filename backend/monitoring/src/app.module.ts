import { BackendInfraModule } from "@eshop/shared/backend-infra";
import { KafkaClientModule, KafkaHealth } from "@eshop/shared/kafka";
import { type DynamicModule, Module, ValidationPipe } from "@nestjs/common";
import { APP_PIPE } from "@nestjs/core";
import { EventsModule } from "@/api/events/events.module.js";
import type { Env } from "@/infra/config/env.js";
import { PrismaModule } from "@/infra/prisma/prisma.module.js";
import { PrismaService } from "@/infra/prisma/prisma.service.js";
import { KafkaReaderModule } from "@/internal/kafka-reader/kafka-reader.module.js";

@Module({})
export class AppModule {
  static forRoot(env: Env): DynamicModule {
    return {
      module: AppModule,
      imports: [
        BackendInfraModule.forRoot("monitoring", {
          database: PrismaService,
          kafka: KafkaHealth,
        }),
        PrismaModule.forRoot(env.DATABASE_URL),
        KafkaClientModule.forRoot({
          service: "monitoring",
          brokers: env.KAFKA_BROKERS,
        }),
        KafkaReaderModule,
        EventsModule,
      ],
      providers: [
        {
          provide: APP_PIPE,
          useFactory: () =>
            new ValidationPipe({ whitelist: true, transform: true }),
        },
      ],
    };
  }
}
