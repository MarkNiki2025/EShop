import type { PaymentStatus } from "@/generated/prisma/client.js";

export type MoneyAction = "confirm" | "refund" | "ignore";
export type CancellationAction = "close" | "refund" | "ignore";

const actionsAfterMoney: Record<PaymentStatus, MoneyAction> = {
  pending: "confirm",
  succeeded: "ignore",
  failed: "refund",
  cancelled: "refund",
  refunded: "ignore",
};

const actionsAfterCancellation: Record<PaymentStatus, CancellationAction> = {
  pending: "close",
  succeeded: "refund",
  failed: "close",
  cancelled: "ignore",
  refunded: "ignore",
};

export function chooseActionAfterMoney(status: PaymentStatus): MoneyAction {
  return actionsAfterMoney[status];
}

export function chooseActionAfterCancellation(
  status: PaymentStatus,
): CancellationAction {
  return actionsAfterCancellation[status];
}
