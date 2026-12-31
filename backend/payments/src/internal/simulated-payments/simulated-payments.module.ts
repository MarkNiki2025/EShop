import { Module } from "@nestjs/common";
import { PaymentsModule } from "@/api/payments/payments.module.js";
import { SimulatedPaymentsService } from "./simulated-payments.service.js";

@Module({
  imports: [PaymentsModule],
  providers: [SimulatedPaymentsService],
})
export class SimulatedPaymentsModule {}
