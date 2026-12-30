import { BackendInfraModule } from "@eshop/shared/backend-infra";
import { KafkaHealth, KafkaModule } from "@eshop/shared/kafka";
import { type DynamicModule, Module } from "@nestjs/common";
import { EmailsModule } from "@/api/emails/emails.module.js";
import type { Env } from "@/infra/config/env.js";
import { PrismaModule } from "@/infra/prisma/prisma.module.js";
import { PrismaService } from "@/infra/prisma/prisma.service.js";
import { MailModule } from "@/internal/mail/mail.module.js";

@Module({})
export class AppModule {
  static forRoot(env: Env): DynamicModule {
    return {
      module: AppModule,
      imports: [
        BackendInfraModule.forRoot("notifications", {
          database: PrismaService,
          kafka: KafkaHealth,
        }),
        PrismaModule.forRoot(env.DATABASE_URL),
        KafkaModule.forRoot({
          service: "notifications",
          brokers: env.KAFKA_BROKERS,
          database: PrismaService,
        }),
        MailModule.forRoot({
          user: env.SMTP_USER,
          password: env.SMTP_PASS,
        }),
        EmailsModule.forRoot(env.SHOP_EMAIL),
      ],
    };
  }
}
