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
  type PaidSession,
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
    const paidSession = this.readPaidSession(request.rawBody, signature);
    if (paidSession) await this.payments.confirmPayment(paidSession);
  }

  private readPaidSession(
    body?: Buffer,
    signature?: string,
  ): PaidSession | null {
    if (!body || !signature) throw new BadRequestException();
    try {
      return this.stripe.readPaidSession(body, signature);
    } catch (error) {
      this.logger.warn({ err: error }, "Webhook rejected");
      throw new BadRequestException();
    }
  }
}
