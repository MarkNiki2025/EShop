import type { ChaosRunRequest } from "@eshop/shared/contracts";
import { IsInt, Max, Min } from "class-validator";

export class ChaosRunDto implements ChaosRunRequest {
  @IsInt()
  @Min(1)
  @Max(1000)
  orderCount!: number;
}
