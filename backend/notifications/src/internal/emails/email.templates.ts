import type { AppEvent, CancelReason } from "@eshop/shared/contracts";
import type { MailMessage } from "@/internal/mail/mail.service.js";

type ConfirmedOrder = AppEvent<"OrderConfirmed">["payload"];
type CancelledOrder = {
  orderId: string;
  customerName: string;
  reason: CancelReason;
};
type EmailContent = Pick<MailMessage, "subject" | "text">;

const priceFormat = new Intl.NumberFormat("uk-UA", {
  style: "currency",
  currency: "UAH",
});

const cancelReasonTexts: Record<CancelReason, string> = {
  OUT_OF_STOCK: "На складі не вистачило товару.",
  PAYMENT_FAILED:
    "Банк відхилив оплату карткою. Спробуйте оформити нове замовлення й оплатити іншою карткою.",
  PAYMENT_TIMEOUT:
    "Ми не отримали оплату за 2 хвилини. Якщо гроші все ж списалися, ми автоматично повернемо їх на картку.",
};

export function createCustomerEmail(order: ConfirmedOrder): EmailContent {
  return {
    subject: `Замовлення ${getOrderNumber(order)} оплачено`,
    text: [
      `Вітаємо, ${order.customer.name}!`,
      "Дякуємо за покупку. Оплату отримано, готуємо замовлення до відправлення.",
      formatItems(order),
      `Доставка: ${order.customer.address}`,
    ].join("\n\n"),
  };
}

export function createShopEmail(order: ConfirmedOrder): EmailContent {
  const { name, phone, email, address } = order.customer;
  return {
    subject: `Зібрати й відправити: замовлення ${getOrderNumber(order)}`,
    text: [
      "Замовлення оплачено. Зберіть:",
      formatItems(order),
      ["Відправити:", name, phone, email, address].join("\n"),
    ].join("\n\n"),
  };
}

export function createCancellationEmail({
  orderId,
  customerName,
  reason,
}: CancelledOrder): EmailContent {
  return {
    subject: `Замовлення ${getOrderNumber({ orderId })} скасовано`,
    text: [
      `Вітаємо, ${customerName}!`,
      "На жаль, ваше замовлення скасовано.",
      `Причина: ${cancelReasonTexts[reason]}`,
    ].join("\n\n"),
  };
}

function formatItems({ items, total }: ConfirmedOrder): string {
  const lines = items.map(
    ({ name, quantity, price }) =>
      `- ${name}, ${quantity} шт., ${formatPrice(price * quantity)}`,
  );
  return [...lines, `Разом: ${formatPrice(total)}`].join("\n");
}

function formatPrice(kopiykas: number): string {
  return priceFormat.format(kopiykas / 100);
}

function getOrderNumber({ orderId }: Pick<ConfirmedOrder, "orderId">): string {
  return orderId.slice(0, 8);
}
