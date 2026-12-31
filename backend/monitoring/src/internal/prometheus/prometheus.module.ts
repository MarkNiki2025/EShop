import { type DynamicModule, Module } from "@nestjs/common";
import { PrometheusService } from "./prometheus.service.js";

@Module({})
export class PrometheusModule {
  static forRoot(prometheusUrl: string): DynamicModule {
    return {
      module: PrometheusModule,
      global: true,
      providers: [
        {
          provide: PrometheusService,
          useFactory: () => new PrometheusService(prometheusUrl),
        },
      ],
      exports: [PrometheusService],
    };
  }
}
