import {
  Controller,
  Get,
  Next,
  Post,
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
    "dead-letters",
    "events",
    "events/stream",
    "orders",
    "orders/:id",
    "services",
    "services/stream",
    "topics",
  ])
  async forwardRead(
    @Req() request: Request,
    @Res() response: Response,
    @Next() next: NextFunction,
  ): Promise<void> {
    await this.monitoring.forward(request, response, next);
  }

  @Post(["dead-letters/replay", "dead-letters/discard"])
  async forwardCommand(
    @Req() request: Request,
    @Res() response: Response,
    @Next() next: NextFunction,
  ): Promise<void> {
    await this.monitoring.forward(request, response, next);
  }
}
