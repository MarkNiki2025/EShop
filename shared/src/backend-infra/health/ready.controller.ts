import { Controller, Get, Inject, Optional } from "@nestjs/common";
import {
  HealthCheck,
  type HealthCheckResult,
  HealthCheckService,
  HealthIndicatorService,
  PrismaHealthIndicator,
} from "@nestjs/terminus";
import type { KafkaHealth } from "@/kafka/client/kafka-health.js";

export const READY_KAFKA = Symbol("READY_KAFKA");
export const READY_DATABASE = Symbol("READY_DATABASE");

export type DatabaseClient = Parameters<PrismaHealthIndicator["pingCheck"]>[1];

const KAFKA_TIMEOUT_MS = 2000;
const DATABASE_TIMEOUT_MS = 2000;

@Controller("ready")
export class ReadyController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly indicators: HealthIndicatorService,
    private readonly prisma: PrismaHealthIndicator,
    @Optional()
    @Inject(READY_DATABASE)
    private readonly database?: DatabaseClient,
    @Optional()
    @Inject(READY_KAFKA)
    private readonly kafka?: KafkaHealth,
  ) {}

  @Get()
  @HealthCheck()
  check(): Promise<HealthCheckResult> {
    const { database, kafka } = this;
    return this.health.check([
      ...(database
        ? [
            () =>
              this.prisma
                .pingCheck("database", database)
                .withTimeout(DATABASE_TIMEOUT_MS),
          ]
        : []),
      ...(kafka
        ? [
            () =>
              this.indicators
                .check("kafka")
                .attempt(() => kafka.ping(KAFKA_TIMEOUT_MS))
                .withTimeout(KAFKA_TIMEOUT_MS),
          ]
        : []),
    ]);
  }
}
