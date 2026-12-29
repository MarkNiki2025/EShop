import { type DynamicModule, Module, type Type } from "@nestjs/common";
import { TerminusModule } from "@nestjs/terminus";
import { HealthController } from "@/backend-infra/health/health.controller.js";
import {
  type DatabaseClient,
  READY_DATABASE,
  ReadyController,
} from "@/backend-infra/health/ready.controller.js";
import { createLoggerModule } from "@/backend-infra/logger/logger.js";
import { MetricsController } from "@/backend-infra/metrics/metrics.controller.js";

interface BackendInfraOptions {
  database?: Type<DatabaseClient>;
}

@Module({})
export class BackendInfraModule {
  static forRoot(
    service: string,
    { database }: BackendInfraOptions = {},
  ): DynamicModule {
    return {
      module: BackendInfraModule,
      imports: [createLoggerModule(service), TerminusModule],
      controllers: [HealthController, ReadyController, MetricsController],
      providers: database
        ? [{ provide: READY_DATABASE, useExisting: database }]
        : [],
    };
  }
}
