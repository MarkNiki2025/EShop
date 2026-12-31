import { type DynamicModule, Module } from "@nestjs/common";
import { LokiService } from "./loki.service.js";

@Module({})
export class LokiModule {
  static forRoot(lokiUrl: string): DynamicModule {
    return {
      module: LokiModule,
      global: true,
      providers: [
        {
          provide: LokiService,
          useFactory: () => new LokiService(lokiUrl),
        },
      ],
      exports: [LokiService],
    };
  }
}
