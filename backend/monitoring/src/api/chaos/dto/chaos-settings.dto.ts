import type { ChaosSettings } from "@eshop/shared/contracts";
import { IsInt, IsNumber, Max, Min } from "class-validator";

const LONGEST_PAYMENT_DELAY_MS = 600_000;

export class ChaosSettingsDto implements ChaosSettings {
  @IsNumber()
  @Min(0)
  @Max(1)
  paymentFailureRate!: number;

  @IsInt()
  @Min(0)
  @Max(LONGEST_PAYMENT_DELAY_MS)
  paymentDelayMs!: number;

  @IsNumber()
  @Min(0)
  @Max(1)
  duplicateRate!: number;

  @IsNumber()
  @Min(0)
  @Max(1)
  outOfOrderRate!: number;
}
