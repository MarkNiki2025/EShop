import {
  type ChaosSettings,
  type ChaosState,
  calmChaosSettings,
  type StoppableServiceName,
} from "@eshop/shared/contracts";
import { ChaosSettingsService } from "@eshop/shared/kafka";
import {
  ConflictException,
  ForbiddenException,
  Injectable,
} from "@nestjs/common";
import { PrismaService } from "@/infra/prisma/prisma.service.js";
import { checkInvariants } from "@/internal/scenario/scenario.domain.js";
import { ScenarioService } from "@/internal/scenario/scenario.service.js";
import { ServiceContainersService } from "@/internal/service-containers/service-containers.service.js";

const SETTINGS_ID = 1;

@Injectable()
export class ChaosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly chaos: ChaosSettingsService,
    private readonly scenario: ScenarioService,
    private readonly containers: ServiceContainersService,
  ) {}

  async getState(): Promise<ChaosState> {
    const isEnabled = this.chaos.isEnabled;
    if (!isEnabled) {
      return {
        isEnabled,
        settings: calmChaosSettings,
        lastRun: null,
        invariants: [],
      };
    }

    const [settings, progress] = await Promise.all([
      this.getSettings(),
      this.scenario.findLastRun(),
    ]);
    return {
      isEnabled,
      settings,
      lastRun: progress?.run ?? null,
      invariants: progress ? checkInvariants(progress, new Date()) : [],
    };
  }

  async getSettings(): Promise<ChaosSettings> {
    if (!this.chaos.isEnabled) return calmChaosSettings;
    const saved = await this.prisma.chaosSettings.findUnique({
      where: { id: SETTINGS_ID },
      omit: { id: true },
    });
    return saved ?? calmChaosSettings;
  }

  async saveSettings({
    paymentFailureRate,
    paymentDelayMs,
    duplicateRate,
    outOfOrderRate,
  }: ChaosSettings): Promise<void> {
    this.assertEnabled();
    const settings = {
      paymentFailureRate,
      paymentDelayMs,
      duplicateRate,
      outOfOrderRate,
    };
    await this.prisma.chaosSettings.upsert({
      where: { id: SETTINGS_ID },
      create: { id: SETTINGS_ID, ...settings },
      update: settings,
    });
  }

  async startRun(orderCount: number): Promise<void> {
    this.assertEnabled();
    const progress = await this.scenario.findLastRun();
    if (progress && this.isStillRunning(progress)) {
      throw new ConflictException("The previous run is not finished");
    }
    await this.scenario.startRun(orderCount);
  }

  async stopService(name: StoppableServiceName): Promise<void> {
    this.assertEnabled();
    await this.containers.stop(name);
  }

  async startService(name: StoppableServiceName): Promise<void> {
    this.assertEnabled();
    await this.containers.start(name);
  }

  private isStillRunning(
    progress: Parameters<typeof checkInvariants>[0],
  ): boolean {
    const hasStuckOrders = checkInvariants(progress, new Date()).some(
      ({ name, violationCount }) =>
        name === "every-order-finished" && violationCount > 0,
    );
    return progress.run.finishedAt === null && !hasStuckOrders;
  }

  private assertEnabled(): void {
    if (!this.chaos.isEnabled) {
      throw new ForbiddenException("Chaos is turned off");
    }
  }
}
