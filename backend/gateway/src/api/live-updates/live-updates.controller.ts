import {
  Controller,
  type MessageEvent,
  Req,
  Sse,
  UseGuards,
} from "@nestjs/common";
import { SkipThrottle } from "@nestjs/throttler";
import type { Observable } from "rxjs";
import type { AuthenticatedRequest } from "@/common/guards/access-token.guard.js";
import { OptionalAccessTokenGuard } from "@/common/guards/optional-access-token.guard.js";
import { LiveUpdatesService } from "./live-updates.service.js";

@Controller("live-updates")
@SkipThrottle()
@UseGuards(OptionalAccessTokenGuard)
export class LiveUpdatesController {
  constructor(private readonly liveUpdates: LiveUpdatesService) {}

  @Sse()
  watch(@Req() request: AuthenticatedRequest): Observable<MessageEvent> {
    return this.liveUpdates.watch(request.userId);
  }
}
