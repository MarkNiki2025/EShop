import { scenarioProducts } from "@eshop/shared/contracts";
import { ChaosSettingsService, OutboxService } from "@eshop/shared/kafka";
import {
  Injectable,
  Logger,
  type OnApplicationBootstrap,
} from "@nestjs/common";
import { createMissingProduct } from "@/infra/prisma/create-missing-product.js";
import { PrismaService } from "@/infra/prisma/prisma.service.js";

@Injectable()
export class ScenarioProductsService implements OnApplicationBootstrap {
  private readonly logger = new Logger(ScenarioProductsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly outbox: OutboxService,
    private readonly chaos: ChaosSettingsService,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    if (!this.chaos.isEnabled) return;
    try {
      await this.createProducts();
    } catch (error) {
      this.logger.error({ err: error }, "Scenario products were not created");
    }
  }

  private async createProducts(): Promise<void> {
    const { prisma, outbox } = this;
    for (const product of scenarioProducts) {
      await createMissingProduct(product, { prisma, outbox });
    }
  }
}
