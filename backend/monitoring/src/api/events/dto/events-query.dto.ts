import {
  type KafkaMessageFilters,
  type PageCursor,
  type ServiceName,
  serviceNameSchema,
} from "@eshop/shared/contracts";
import { Transform, Type } from "class-transformer";
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsPositive,
  IsString,
  MinLength,
} from "class-validator";

export class EventsQueryDto implements KafkaMessageFilters, PageCursor {
  @IsOptional()
  @IsIn(serviceNameSchema.options)
  service?: ServiceName;

  @IsOptional()
  @IsString()
  @MinLength(1)
  type?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  correlationId?: string;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    value === "true" || value === "false" ? value === "true" : value,
  )
  @IsBoolean()
  errorsOnly?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  before?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  after?: number;
}
