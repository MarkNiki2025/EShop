import type { Topic } from "@eshop/shared/contracts";
import { Controller, Get, type MessageEvent, Sse } from "@nestjs/common";
import type { Observable } from "rxjs";
import { TopicsService } from "./topics.service.js";

@Controller("topics")
export class TopicsController {
  constructor(private readonly topics: TopicsService) {}

  @Get()
  async getTopics(): Promise<Topic[]> {
    return this.topics.getTopics();
  }

  @Sse("stream")
  watch(): Observable<MessageEvent> {
    return this.topics.watch();
  }
}
