import { Type } from "class-transformer";
import { IsInt, IsOptional, IsPositive } from "class-validator";

export class DeadLettersQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  before?: number;
}
