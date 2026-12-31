import type { ChaosSettings, ChaosState } from "@eshop/shared/contracts";
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
} from "@nestjs/common";
import { ChaosService } from "./chaos.service.js";
import { ChaosRunDto } from "./dto/chaos-run.dto.js";
import { ChaosSettingsDto } from "./dto/chaos-settings.dto.js";
import { StoppableServiceDto } from "./dto/stoppable-service.dto.js";

@Controller("chaos")
export class ChaosController {
  constructor(private readonly chaos: ChaosService) {}

  @Get()
  async getState(): Promise<ChaosState> {
    return this.chaos.getState();
  }

  @Get("settings")
  async getSettings(): Promise<ChaosSettings> {
    return this.chaos.getSettings();
  }

  @Put("settings")
  @HttpCode(HttpStatus.NO_CONTENT)
  async saveSettings(@Body() settings: ChaosSettingsDto): Promise<void> {
    await this.chaos.saveSettings(settings);
  }

  @Post("runs")
  @HttpCode(HttpStatus.NO_CONTENT)
  async startRun(@Body() { orderCount }: ChaosRunDto): Promise<void> {
    await this.chaos.startRun(orderCount);
  }

  @Post("services/:name/stop")
  @HttpCode(HttpStatus.NO_CONTENT)
  async stopService(@Param() { name }: StoppableServiceDto): Promise<void> {
    await this.chaos.stopService(name);
  }

  @Post("services/:name/start")
  @HttpCode(HttpStatus.NO_CONTENT)
  async startService(@Param() { name }: StoppableServiceDto): Promise<void> {
    await this.chaos.startService(name);
  }
}
