import { isScenarioEmail } from "@eshop/shared/contracts";
import { Injectable, Logger } from "@nestjs/common";
import { createTransport, type Transporter } from "nodemailer";

const SMTP_HOST = "smtp.gmail.com";
const SMTP_PORT = 465;
const SEND_TIMEOUT_MS = 10_000;

export interface MailOptions {
  user: string | undefined;
  password: string | undefined;
}

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
}

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: Transporter | undefined;

  constructor(private readonly options: MailOptions) {
    const { user, password } = options;
    if (!user || !password) return;
    this.transporter = createTransport({
      host: SMTP_HOST,
      port: SMTP_PORT,
      secure: true,
      auth: { user, pass: password },
      connectionTimeout: SEND_TIMEOUT_MS,
      greetingTimeout: SEND_TIMEOUT_MS,
      socketTimeout: SEND_TIMEOUT_MS,
    });
  }

  async send({ to, subject, text }: MailMessage): Promise<void> {
    if (isScenarioEmail(to)) {
      this.logger.log({ subject }, "Scenario email only logged");
      return;
    }
    if (!this.transporter) {
      this.logger.warn(
        { subject },
        "SMTP is not configured, email only logged",
      );
      return;
    }
    await this.transporter.sendMail({
      from: this.options.user,
      to,
      subject,
      text,
    });
  }
}
