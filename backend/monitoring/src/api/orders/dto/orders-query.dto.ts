import { Type } from "class-transformer";
import { IsInt, IsOptional, IsPositive } from "class-validator";

export class OrdersQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  before?: number;
}
