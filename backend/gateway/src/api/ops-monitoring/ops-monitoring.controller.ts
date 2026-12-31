import { Controller, Get, Next, Req, Res, UseGuards } from "@nestjs/common";
import type { NextFunction, Request, Response } from "express";
import { OperatorGuard } from "@/common/guards/operator.guard.js";
import { OpsMonitoringService } from "./ops-monitoring.service.js";

@Controller("ops")
@UseGuards(OperatorGuard)
export class OpsMonitoringController {
  constructor(private readonly monitoring: OpsMonitoringService) {}

  @Get("events")
  async forward(
    @Req() request: Request,
    @Res() response: Response,
    @Next() next: NextFunction,
  ): Promise<void> {
    await this.monitoring.forward(request, response, next);
  }
}
