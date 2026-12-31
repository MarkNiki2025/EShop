import { type DynamicModule, Module } from "@nestjs/common";
import {
  type ChaosOptions,
  ChaosSettingsService,
} from "./chaos-settings.service.js";
import { DeliveryChaosService } from "./delivery-chaos.service.js";

@Module({})
export class ChaosModule {
  static forRoot(options: ChaosOptions): DynamicModule {
    return {
      module: ChaosModule,
      global: true,
      providers: [
        {
          provide: ChaosSettingsService,
          useFactory: () => new ChaosSettingsService(options),
        },
        DeliveryChaosService,
      ],
      exports: [ChaosSettingsService, DeliveryChaosService],
    };
  }
}
