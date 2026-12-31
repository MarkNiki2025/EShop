import { randomUUID } from "node:crypto";
import type { AppEvent } from "@eshop/shared/contracts";
import type { OutboxService } from "@eshop/shared/kafka";
import { describe, expect, it, vi } from "vitest";
import type { PrismaService } from "@/infra/prisma/prisma.service.js";
import { EmailSenderService } from "@/internal/email-sender/email-sender.service.js";
import type { MailMessage, MailService } from "@/internal/mail/mail.service.js";

function createEmail(id: number, kind: "shop" | "customer") {
  return {
    id,
    orderId: randomUUID(),
    kind,
    to: kind,
    subject: "s",
    text: "t",
    correlationId: `request-${id}`,
    causationId: randomUUID(),
    sentAt: null as Date | null,
  };
}

function createSender(emails: ReturnType<typeof createEmail>[]) {
  const transaction = {
    email: {
      update: async ({ where }: { where: { id: number } }) => {
        for (const email of emails) {
          if (email.id === where.id) email.sentAt = new Date();
        }
      },
    },
  };
  const prisma = {
    email: {
      findMany: async () => emails.filter(({ sentAt }) => !sentAt),
    },
    $transaction: (action: (client: typeof transaction) => Promise<void>) =>
      action(transaction),
  } as unknown as PrismaService;
  const delivered: string[] = [];
  const send = vi.fn(async ({ to }: MailMessage) => {
    delivered.push(to);
  });
  const published: AppEvent[] = [];
  const outbox = {
    add: async (_: unknown, _key: string, event: AppEvent) => {
      published.push(event);
    },
  } as unknown as OutboxService;
  const sender = new EmailSenderService(
    prisma,
    { send } as unknown as MailService,
    outbox,
  );
  return { sender, send, delivered, published };
}

describe("EmailSenderService", () => {
  it("repeats only the email that failed", async () => {
    const { sender, send, delivered, published } = createSender([
      createEmail(1, "shop"),
      createEmail(2, "customer"),
    ]);
    send.mockRejectedValueOnce(new Error("Gmail is down"));

    expect(await sender.sendPending()).toBe(false);
    expect(delivered).toEqual(["customer"]);
    expect(published).toHaveLength(1);
    expect(await sender.sendPending()).toBe(true);
    expect(delivered).toEqual(["customer", "shop"]);
    expect(published).toHaveLength(2);
  });

  it("links EmailSent to the event that asked for the email", async () => {
    const email = createEmail(1, "customer");
    const { sender, published } = createSender([email]);

    await sender.sendPending();

    expect(published).toMatchObject([
      {
        type: "EmailSent",
        correlationId: email.correlationId,
        causationId: email.causationId,
        payload: { orderId: email.orderId, kind: "customer" },
      },
    ]);
  });
});
