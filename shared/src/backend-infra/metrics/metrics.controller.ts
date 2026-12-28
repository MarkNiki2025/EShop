import { Controller, Get, Header } from "@nestjs/common";
import { collectDefaultMetrics, Registry } from "@prometheus-io/client";

@Controller("metrics")
export class MetricsController {
  private readonly registry = new Registry();

  constructor() {
    collectDefaultMetrics({ register: this.registry });
  }

  @Get()
  @Header("Content-Type", Registry.PROMETHEUS_CONTENT_TYPE)
  read(): Promise<string> {
    return this.registry.metrics();
  }
}
