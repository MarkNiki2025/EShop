import type { Topic } from "@eshop/shared/contracts";
import { Controller, Get } from "@nestjs/common";
import { TopicsService } from "./topics.service.js";

@Controller("topics")
export class TopicsController {
  constructor(private readonly topics: TopicsService) {}

  @Get()
  async getTopics(): Promise<Topic[]> {
    return this.topics.getTopics();
  }
}
