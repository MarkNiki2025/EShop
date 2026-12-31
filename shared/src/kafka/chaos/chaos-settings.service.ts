import { setTimeout } from "node:timers/promises";
import {
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnModuleDestroy,
} from "@nestjs/common";
import {
  type ChaosSettings,
  calmChaosSettings,
  chaosSettingsSchema,
} from "@/contracts/monitoring.js";

const REFRESH_INTERVAL_MS = 2_000;
const REQUEST_TIMEOUT_MS = 1_500;

export interface ChaosOptions {
  isEnabled: boolean;
  monitoringUrl: string;
}

@Injectable()
export class ChaosSettingsService
  implements OnApplicationBootstrap, OnModuleDestroy
{
  private readonly logger = new Logger(ChaosSettingsService.name);
  private readonly stopping = new AbortController();
  private settings = calmChaosSettings;
  private loop: Promise<void> | undefined;

  constructor(private readonly options: ChaosOptions) {}

  get isEnabled(): boolean {
    return this.options.isEnabled;
  }

  getSettings(): ChaosSettings {
    return this.settings;
  }

  onApplicationBootstrap(): void {
    if (this.isEnabled) this.loop = this.run();
  }

  async onModuleDestroy(): Promise<void> {
    this.stopping.abort();
    await this.loop;
  }

  private async run(): Promise<void> {
    while (!this.stopping.signal.aborted) {
      await this.refresh().catch((error: unknown) => {
        this.logger.debug({ err: error }, "Chaos settings were not refreshed");
      });
      await this.pause();
    }
  }

  private async refresh(): Promise<void> {
    const url = new URL("/chaos/settings", this.options.monitoringUrl);
    const response = await fetch(url, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    this.settings = chaosSettingsSchema.parse(await response.json());
  }

  private async pause(): Promise<void> {
    const { signal } = this.stopping;
    await setTimeout(REFRESH_INTERVAL_MS, undefined, { signal }).catch(
      () => undefined,
    );
  }
}
