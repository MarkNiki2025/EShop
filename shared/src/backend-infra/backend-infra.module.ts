import { type DynamicModule, Module } from "@nestjs/common";
import { TerminusModule } from "@nestjs/terminus";
import { HealthController } from "@/backend-infra/health/health.controller.js";
import { createLoggerModule } from "@/backend-infra/logger/logger.js";
import { MetricsController } from "@/backend-infra/metrics/metrics.controller.js";

@Module({})
export class BackendInfraModule {
  static forRoot(service: string): DynamicModule {
    return {
      module: BackendInfraModule,
      imports: [createLoggerModule(service), TerminusModule],
      controllers: [HealthController, MetricsController],
    };
  }
}
