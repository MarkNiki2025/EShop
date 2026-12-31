import { Controller, Get, Next, Req, Res, UseGuards } from "@nestjs/common";
import { SkipThrottle } from "@nestjs/throttler";
import type { NextFunction, Request, Response } from "express";
import { OperatorGuard } from "@/common/guards/operator.guard.js";
import { OpsMonitoringService } from "./ops-monitoring.service.js";

@Controller("ops")
@SkipThrottle()
@UseGuards(OperatorGuard)
export class OpsMonitoringController {
  constructor(private readonly monitoring: OpsMonitoringService) {}

  @Get([
    "events",
    "events/stream",
    "orders",
    "orders/:id",
    "services",
    "services/stream",
    "topics",
  ])
  async forward(
    @Req() request: Request,
    @Res() response: Response,
    @Next() next: NextFunction,
  ): Promise<void> {
    await this.monitoring.forward(request, response, next);
  }
}
