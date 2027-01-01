import {
  Controller,
  Get,
  Next,
  Post,
  Put,
  Req,
  Res,
  UseGuards,
} from "@nestjs/common";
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
    "chaos",
    "dead-letters",
    "dead-letters/stream",
    "events",
    "events/stream",
    "orders",
    "orders/stream",
    "orders/:id",
    "orders/:id/stream",
    "services",
    "services/stream",
    "topics",
    "topics/stream",
  ])
  async forwardRead(
    @Req() request: Request,
    @Res() response: Response,
    @Next() next: NextFunction,
  ): Promise<void> {
    await this.monitoring.forward(request, response, next);
  }

  @Put("chaos/settings")
  async forwardChange(
    @Req() request: Request,
    @Res() response: Response,
    @Next() next: NextFunction,
  ): Promise<void> {
    await this.monitoring.forward(request, response, next);
  }

  @Post([
    "chaos/runs",
    "chaos/services/:name/start",
    "chaos/services/:name/stop",
    "dead-letters/discard",
    "dead-letters/replay",
  ])
  async forwardCommand(
    @Req() request: Request,
    @Res() response: Response,
    @Next() next: NextFunction,
  ): Promise<void> {
    await this.monitoring.forward(request, response, next);
  }
}
