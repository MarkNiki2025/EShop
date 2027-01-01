import { type DynamicModule, Module } from "@nestjs/common";
import { type S3Options, S3Service } from "./s3.service.js";

@Module({})
export class S3Module {
  static forRoot(options: S3Options): DynamicModule {
    return {
      module: S3Module,
      global: true,
      providers: [
        {
          provide: S3Service,
          useFactory: () => new S3Service(options),
        },
      ],
      exports: [S3Service],
    };
  }
}
