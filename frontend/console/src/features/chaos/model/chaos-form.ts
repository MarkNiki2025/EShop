import type { ChaosSettings } from "@eshop/shared/contracts";
import { z } from "zod";

const PERCENT = 100;
const percentSchema = z.int().min(0).max(PERCENT);

export const chaosFormSchema = z.object({
  paymentFailurePercent: percentSchema,
  paymentDelayMs: z.int().min(0),
  duplicatePercent: percentSchema,
  outOfOrderPercent: percentSchema,
});

export type ChaosFormValues = z.infer<typeof chaosFormSchema>;

export function toFormValues(settings: ChaosSettings): ChaosFormValues {
  return {
    paymentFailurePercent: Math.round(settings.paymentFailureRate * PERCENT),
    paymentDelayMs: settings.paymentDelayMs,
    duplicatePercent: Math.round(settings.duplicateRate * PERCENT),
    outOfOrderPercent: Math.round(settings.outOfOrderRate * PERCENT),
  };
}

export function toChaosSettings(values: ChaosFormValues): ChaosSettings {
  return {
    paymentFailureRate: values.paymentFailurePercent / PERCENT,
    paymentDelayMs: values.paymentDelayMs,
    duplicateRate: values.duplicatePercent / PERCENT,
    outOfOrderRate: values.outOfOrderPercent / PERCENT,
  };
}
