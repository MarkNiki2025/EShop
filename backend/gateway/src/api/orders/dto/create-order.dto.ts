import type { CreateOrderRequest } from "@eshop/shared/contracts";
import { Type } from "class-transformer";
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsDefined,
  IsInt,
  IsPositive,
  IsUUID,
  ValidateNested,
} from "class-validator";
import { CustomerDto } from "@/common/dto/customer.dto.js";

class OrderedItemDto {
  @IsUUID()
  productId!: string;

  @IsInt()
  @IsPositive()
  quantity!: number;
}

export class CreateOrderDto implements CreateOrderRequest {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @ArrayUnique((item?: OrderedItemDto) => item?.productId)
  @ValidateNested({ each: true })
  @Type(() => OrderedItemDto)
  items!: OrderedItemDto[];

  @IsDefined()
  @ValidateNested()
  @Type(() => CustomerDto)
  customer!: CustomerDto;
}
