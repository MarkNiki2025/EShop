import type { ServiceName } from "@eshop/shared/contracts";
import { type DynamicModule, Module } from "@nestjs/common";
import { ServicesController } from "./services.controller.js";
import { ServicesService } from "./services.service.js";

@Module({})
export class ServicesModule {
  static forRoot(serviceUrls: Record<ServiceName, string>): DynamicModule {
    return {
      module: ServicesModule,
      controllers: [ServicesController],
      providers: [
        {
          provide: ServicesService,
          useFactory: () => new ServicesService(serviceUrls),
        },
      ],
    };
  }
}
