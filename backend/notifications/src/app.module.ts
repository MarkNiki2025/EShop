import { BackendInfraModule } from "@eshop/shared/backend-infra";
import {
  ChaosModule,
  KafkaHealth,
  KafkaModule,
  OutboxModule,
} from "@eshop/shared/kafka";
import { type DynamicModule, Module } from "@nestjs/common";
import type { Env } from "@/infra/config/env.js";
import { PrismaModule } from "@/infra/prisma/prisma.module.js";
import { PrismaService } from "@/infra/prisma/prisma.service.js";
import { EmailSenderModule } from "@/internal/email-sender/email-sender.module.js";
import { EmailsModule } from "@/internal/emails/emails.module.js";
import { MailModule } from "@/internal/mail/mail.module.js";

@Module({})
export class AppModule {
  static forRoot(env: Env): DynamicModule {
    return {
      module: AppModule,
      imports: [
        BackendInfraModule.forRoot("notifications", {
          lokiUrl: env.LOKI_URL,
          database: PrismaService,
          kafka: KafkaHealth,
        }),
        PrismaModule.forRoot(env.DATABASE_URL),
        KafkaModule.forRoot({
          service: "notifications",
          brokers: env.KAFKA_BROKERS,
          database: PrismaService,
        }),
        ChaosModule.forRoot({
          isEnabled: env.CHAOS_ENABLED,
          monitoringUrl: env.MONITORING_URL,
        }),
        OutboxModule.forRoot(PrismaService),
        MailModule.forRoot({
          user: env.SMTP_USER,
          password: env.SMTP_PASS,
        }),
        EmailsModule.forRoot(env.SHOP_EMAIL),
        EmailSenderModule,
      ],
    };
  }
}
