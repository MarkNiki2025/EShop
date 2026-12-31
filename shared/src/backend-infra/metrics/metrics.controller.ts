import { Controller, Get, Header } from "@nestjs/common";
import { Registry } from "@prometheus-io/client";
import { metricsRegistry } from "./metrics-registry.js";

@Controller("metrics")
export class MetricsController {
  @Get()
  @Header("Content-Type", Registry.PROMETHEUS_CONTENT_TYPE)
  read(): Promise<string> {
    return metricsRegistry.metrics();
  }
}
