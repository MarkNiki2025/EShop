import {
  type ChangeStockRequest,
  STOCK_CHANGE_MAX,
} from "@eshop/shared/contracts";
import { IsInt, Max, Min, NotEquals } from "class-validator";

export class ChangeStockDto implements ChangeStockRequest {
  @IsInt()
  @Min(-STOCK_CHANGE_MAX)
  @Max(STOCK_CHANGE_MAX)
  @NotEquals(0)
  change!: number;
}
