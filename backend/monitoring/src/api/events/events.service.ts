import type {
  KafkaMessageFilters,
  KafkaMessagesPage,
  PageCursor,
} from "@eshop/shared/contracts";
import { Injectable } from "@nestjs/common";
import { PrismaService } from "@/infra/prisma/prisma.service.js";
import { toKafkaMessage } from "@/internal/kafka-messages/kafka-message.domain.js";
import { buildPageQuery, toNewestFirstPage } from "./events.domain.js";

@Injectable()
export class EventsService {
  constructor(private readonly prisma: PrismaService) {}

  async getPage(
    filters: KafkaMessageFilters,
    cursor: PageCursor,
  ): Promise<KafkaMessagesPage> {
    const found = await this.prisma.kafkaMessage.findMany(
      buildPageQuery(filters, cursor),
    );
    const { rows, hasMore } = toNewestFirstPage(found, cursor);
    return { messages: rows.map(toKafkaMessage), hasMore };
  }
}
