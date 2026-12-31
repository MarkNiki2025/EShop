import { type DynamicModule, Module, type Type } from "@nestjs/common";
import { TerminusModule } from "@nestjs/terminus";
import { HealthController } from "@/backend-infra/health/health.controller.js";
import {
  type DatabaseClient,
  READY_DATABASE,
  READY_KAFKA,
  ReadyController,
} from "@/backend-infra/health/ready.controller.js";
import { createLoggerModule } from "@/backend-infra/logger/logger.js";
import { MetricsController } from "@/backend-infra/metrics/metrics.controller.js";
import type { KafkaHealth } from "@/kafka/client/kafka-health.js";

interface BackendInfraOptions {
  lokiUrl: string;
  database?: Type<DatabaseClient>;
  kafka?: Type<KafkaHealth>;
}

@Module({})
export class BackendInfraModule {
  static forRoot(
    service: string,
    { lokiUrl, database, kafka }: BackendInfraOptions,
  ): DynamicModule {
    return {
      module: BackendInfraModule,
      imports: [createLoggerModule(service, lokiUrl), TerminusModule],
      controllers: [HealthController, ReadyController, MetricsController],
      providers: [
        ...(database
          ? [{ provide: READY_DATABASE, useExisting: database }]
          : []),
        ...(kafka ? [{ provide: READY_KAFKA, useExisting: kafka }] : []),
      ],
    };
  }
}
