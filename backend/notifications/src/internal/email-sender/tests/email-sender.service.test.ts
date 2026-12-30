import { describe, expect, it, vi } from "vitest";
import type { PrismaService } from "@/infra/prisma/prisma.service.js";
import { EmailSenderService } from "@/internal/email-sender/email-sender.service.js";
import type { MailMessage, MailService } from "@/internal/mail/mail.service.js";

function createEmail(id: number, to: string) {
  return { id, to, subject: "s", text: "t", sentAt: null as Date | null };
}

describe("EmailSenderService", () => {
  it("repeats only the email that failed", async () => {
    const emails = [createEmail(1, "shop"), createEmail(2, "customer")];
    const prisma = {
      email: {
        findMany: async () => emails.filter(({ sentAt }) => !sentAt),
        update: async ({ where }: { where: { id: number } }) => {
          for (const email of emails) {
            if (email.id === where.id) email.sentAt = new Date();
          }
        },
      },
    } as unknown as PrismaService;
    const delivered: string[] = [];
    const send = vi.fn(async ({ to }: MailMessage) => {
      delivered.push(to);
    });
    send.mockRejectedValueOnce(new Error("Gmail is down"));
    const sender = new EmailSenderService(prisma, {
      send,
    } as unknown as MailService);

    expect(await sender.sendPending()).toBe(false);
    expect(delivered).toEqual(["customer"]);
    expect(await sender.sendPending()).toBe(true);
    expect(delivered).toEqual(["customer", "shop"]);
  });
});
