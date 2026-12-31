import { type DynamicModule, Module } from "@nestjs/common";
import { OpsMonitoringController } from "./ops-monitoring.controller.js";
import { OpsMonitoringService } from "./ops-monitoring.service.js";

@Module({})
export class OpsMonitoringModule {
  static forRoot(monitoringUrl: string): DynamicModule {
    return {
      module: OpsMonitoringModule,
      controllers: [OpsMonitoringController],
      providers: [
        {
          provide: OpsMonitoringService,
          useFactory: () => new OpsMonitoringService(monitoringUrl),
        },
      ],
    };
  }
}
