import type { DeadLettersPage } from "@eshop/shared/contracts";
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  type MessageEvent,
  Post,
  Query,
  Sse,
} from "@nestjs/common";
import type { Observable } from "rxjs";
import { DeadLettersService } from "./dead-letters.service.js";
import { DeadLetterSelectionDto } from "./dto/dead-letter-selection.dto.js";
import { DeadLettersQueryDto } from "./dto/dead-letters-query.dto.js";

@Controller("dead-letters")
export class DeadLettersController {
  constructor(private readonly deadLetters: DeadLettersService) {}

  @Sse("stream")
  watch(): Observable<MessageEvent> {
    return this.deadLetters.watch();
  }

  @Get()
  async getPage(
    @Query() { before }: DeadLettersQueryDto,
  ): Promise<DeadLettersPage> {
    return this.deadLetters.getPage(before);
  }

  @Post("replay")
  @HttpCode(HttpStatus.NO_CONTENT)
  async replay(@Body() { positions }: DeadLetterSelectionDto): Promise<void> {
    await this.deadLetters.replay(positions);
  }

  @Post("discard")
  @HttpCode(HttpStatus.NO_CONTENT)
  async discard(@Body() { positions }: DeadLetterSelectionDto): Promise<void> {
    await this.deadLetters.discard(positions);
  }
}
