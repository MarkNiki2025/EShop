import { Controller, Get, Inject, Optional } from "@nestjs/common";
import {
  HealthCheck,
  type HealthCheckResult,
  HealthCheckService,
  PrismaHealthIndicator,
} from "@nestjs/terminus";

export const READY_DATABASE = Symbol("READY_DATABASE");

export type DatabaseClient = Parameters<PrismaHealthIndicator["pingCheck"]>[1];

const DATABASE_TIMEOUT_MS = 2000;

@Controller("ready")
export class ReadyController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly prisma: PrismaHealthIndicator,
    @Optional()
    @Inject(READY_DATABASE)
    private readonly database?: DatabaseClient,
  ) {}

  @Get()
  @HealthCheck()
  check(): Promise<HealthCheckResult> {
    const { database } = this;
    if (!database) return this.health.check([]);
    return this.health.check([
      () =>
        this.prisma
          .pingCheck("database", database)
          .withTimeout(DATABASE_TIMEOUT_MS),
    ]);
  }
}
