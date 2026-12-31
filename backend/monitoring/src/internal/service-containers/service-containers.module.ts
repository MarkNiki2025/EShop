import { type DynamicModule, Module } from "@nestjs/common";
import { ServiceContainersService } from "./service-containers.service.js";

@Module({})
export class ServiceContainersModule {
  static forRoot(dockerProxyUrl: string | undefined): DynamicModule {
    return {
      module: ServiceContainersModule,
      global: true,
      providers: [
        {
          provide: ServiceContainersService,
          useFactory: () => new ServiceContainersService(dockerProxyUrl),
        },
      ],
      exports: [ServiceContainersService],
    };
  }
}
