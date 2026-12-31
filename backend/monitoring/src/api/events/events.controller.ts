import type { KafkaMessagesPage } from "@eshop/shared/contracts";
import {
  BadRequestException,
  Controller,
  Get,
  type MessageEvent,
  Query,
  Sse,
} from "@nestjs/common";
import type { Observable } from "rxjs";
import { EventsQueryDto } from "./dto/events-query.dto.js";
import { EventsService } from "./events.service.js";

@Controller("events")
export class EventsController {
  constructor(private readonly events: EventsService) {}

  @Sse("stream")
  watch(@Query() filters: EventsQueryDto): Observable<MessageEvent> {
    return this.events.watch(filters);
  }

  @Get()
  async getPage(
    @Query() { before, after, ...filters }: EventsQueryDto,
  ): Promise<KafkaMessagesPage> {
    if (before !== undefined && after !== undefined) {
      throw new BadRequestException("Use either before or after, not both");
    }
    return this.events.getPage(filters, { before, after });
  }
}
