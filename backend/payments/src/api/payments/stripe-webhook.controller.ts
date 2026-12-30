import {
  BadRequestException,
  Controller,
  Headers,
  HttpCode,
  Logger,
  Post,
  type RawBodyRequest,
  Req,
} from "@nestjs/common";
import {
  type PaymentNotice,
  StripeService,
} from "@/infra/stripe/stripe.service.js";
import { PaymentsService } from "./payments.service.js";

@Controller("webhooks/stripe")
export class StripeWebhookController {
  private readonly logger = new Logger(StripeWebhookController.name);

  constructor(
    private readonly stripe: StripeService,
    private readonly payments: PaymentsService,
  ) {}

  @Post()
  @HttpCode(200)
  async receiveWebhook(
    @Req() request: RawBodyRequest<object>,
    @Headers("stripe-signature") signature?: string,
  ): Promise<void> {
    const notice = this.readPaymentNotice(request.rawBody, signature);
    if (notice?.kind === "paid") await this.payments.acceptMoney(notice);
    if (notice?.kind === "declined") await this.payments.failPayment(notice);
  }

  private readPaymentNotice(
    body?: Buffer,
    signature?: string,
  ): PaymentNotice | null {
    if (!body || !signature) throw new BadRequestException();
    try {
      return this.stripe.readPaymentNotice(body, signature);
    } catch (error) {
      this.logger.warn({ err: error }, "Webhook rejected");
      throw new BadRequestException();
    }
  }
}
