import { type DynamicModule, Module } from "@nestjs/common";
import { EmailSender } from "./email.sender.js";
import { EmailsService, SHOP_EMAIL } from "./emails.service.js";

@Module({})
export class EmailsModule {
  static forRoot(shopEmail: string): DynamicModule {
    return {
      module: EmailsModule,
      providers: [
        { provide: SHOP_EMAIL, useValue: shopEmail },
        EmailsService,
        EmailSender,
      ],
    };
  }
}
