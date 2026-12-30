import {
  PASSWORD_MIN_LENGTH,
  type RegisterRequest,
} from "@eshop/shared/contracts";
import { Length } from "class-validator";
import { CustomerDto } from "@/common/dto/customer.dto.js";

export class RegisterDto extends CustomerDto implements RegisterRequest {
  @Length(PASSWORD_MIN_LENGTH, 128)
  password!: string;
}
