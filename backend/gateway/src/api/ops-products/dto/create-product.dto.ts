import {
  type CreateProductRequest,
  PRODUCT_NAME_MAX_LENGTH,
  PRODUCT_PRICE_MAX,
  type ProductCategory,
  productCategories,
  productImageUrls,
  STOCK_CHANGE_MAX,
} from "@eshop/shared/contracts";
import {
  IsIn,
  IsInt,
  IsString,
  Length,
  Max,
  Min,
  ValidateIf,
} from "class-validator";
import { Trim } from "@/common/dto/transforms.js";

export class CreateProductDto implements CreateProductRequest {
  @Trim()
  @IsString()
  @Length(1, PRODUCT_NAME_MAX_LENGTH)
  name!: string;

  @IsIn(productCategories)
  category!: ProductCategory;

  @IsInt()
  @Min(1)
  @Max(PRODUCT_PRICE_MAX)
  price!: number;

  @IsInt()
  @Min(0)
  @Max(STOCK_CHANGE_MAX)
  stock!: number;

  @ValidateIf(({ imageUrl }: CreateProductDto) => imageUrl !== null)
  @IsIn(productImageUrls)
  imageUrl!: CreateProductRequest["imageUrl"];
}
