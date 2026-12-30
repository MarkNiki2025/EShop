import { type DynamicModule, Module } from "@nestjs/common";
import { type MailOptions, MailService } from "./mail.service.js";

@Module({})
export class MailModule {
  static forRoot(options: MailOptions): DynamicModule {
    return {
      module: MailModule,
      global: true,
      providers: [
        { provide: MailService, useFactory: () => new MailService(options) },
      ],
      exports: [MailService],
    };
  }
}
