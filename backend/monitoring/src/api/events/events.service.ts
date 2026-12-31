import type {
  KafkaMessageFilters,
  KafkaMessagesPage,
  PageCursor,
} from "@eshop/shared/contracts";
import { Injectable, type MessageEvent } from "@nestjs/common";
import { filter, interval, map, merge, type Observable, takeUntil } from "rxjs";
import { toNewestFirstPage } from "@/common/pagination.js";
import { PrismaService } from "@/infra/prisma/prisma.service.js";
import { toKafkaMessage } from "@/internal/kafka-messages/kafka-message.domain.js";
import { KafkaMessagesService } from "@/internal/kafka-messages/kafka-messages.service.js";
import { buildPageQuery, matchesFilters } from "./events.domain.js";

const HEARTBEAT_MS = 25_000;

@Injectable()
export class EventsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly messages: KafkaMessagesService,
  ) {}

  watch(filters: KafkaMessageFilters): Observable<MessageEvent> {
    const matching = this.messages.watchSaved().pipe(
      filter((message) => matchesFilters(message, filters)),
      map((message) => ({ type: "kafka.message", data: message })),
    );
    const heartbeat = interval(HEARTBEAT_MS).pipe(
      map(() => ({ comment: "heartbeat" })),
    );
    return merge(matching, heartbeat).pipe(
      takeUntil(this.messages.watchStop()),
    );
  }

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
