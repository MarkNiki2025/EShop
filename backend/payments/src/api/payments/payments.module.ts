import { Module } from "@nestjs/common";
import { PaymentsService } from "./payments.service.js";
import { StripeWebhookController } from "./stripe-webhook.controller.js";

@Module({
  controllers: [StripeWebhookController],
  providers: [PaymentsService],
  exports: [PaymentsService],
})
export class PaymentsModule {}
