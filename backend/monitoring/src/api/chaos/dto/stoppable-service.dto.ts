import {
  type StoppableServiceName,
  stoppableServices,
} from "@eshop/shared/contracts";
import { IsIn } from "class-validator";

export class StoppableServiceDto {
  @IsIn(stoppableServices)
  name!: StoppableServiceName;
}
