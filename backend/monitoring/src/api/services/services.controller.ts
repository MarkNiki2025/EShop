import type { ServiceState } from "@eshop/shared/contracts";
import { Controller, Get, type MessageEvent, Sse } from "@nestjs/common";
import type { Observable } from "rxjs";
import { ServicesService } from "./services.service.js";

@Controller("services")
export class ServicesController {
  constructor(private readonly services: ServicesService) {}

  @Get()
  async getStates(): Promise<ServiceState[]> {
    return this.services.getStates();
  }

  @Sse("stream")
  watch(): Observable<MessageEvent> {
    return this.services.watch();
  }
}
