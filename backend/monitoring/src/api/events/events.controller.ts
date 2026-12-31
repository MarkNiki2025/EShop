import type { KafkaMessagesPage } from "@eshop/shared/contracts";
import { BadRequestException, Controller, Get, Query } from "@nestjs/common";
import { EventsQueryDto } from "./dto/events-query.dto.js";
import { EventsService } from "./events.service.js";

@Controller("events")
export class EventsController {
  constructor(private readonly events: EventsService) {}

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
