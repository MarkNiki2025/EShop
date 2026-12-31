import { Injectable } from "@nestjs/common";
import { ChaosSettingsService } from "./chaos-settings.service.js";
import { isChosen } from "./is-chosen.js";

const POSTPONE_MS = 2_000;

@Injectable()
export class DeliveryChaosService {
  private readonly postponedUntil = new Map<bigint, number>();

  constructor(private readonly chaos: ChaosSettingsService) {}

  shouldDuplicate(): boolean {
    return isChosen(this.chaos.getSettings().duplicateRate);
  }

  shouldPostpone(position: bigint): boolean {
    const until = this.postponedUntil.get(position);
    if (until !== undefined) {
      if (Date.now() < until) return true;
      this.postponedUntil.delete(position);
      return false;
    }

    if (!isChosen(this.chaos.getSettings().outOfOrderRate)) return false;
    this.postponedUntil.set(position, Date.now() + POSTPONE_MS);
    return true;
  }
}
