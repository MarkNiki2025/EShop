import {
  type DeadLetterSelection,
  MAX_SELECTED_DEAD_LETTERS,
} from "@eshop/shared/contracts";
import {
  ArrayMaxSize,
  ArrayNotEmpty,
  IsArray,
  IsInt,
  IsPositive,
} from "class-validator";

export class DeadLetterSelectionDto implements DeadLetterSelection {
  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(MAX_SELECTED_DEAD_LETTERS)
  @IsInt({ each: true })
  @IsPositive({ each: true })
  positions!: number[];
}
