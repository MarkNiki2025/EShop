import {
  PASSWORD_MIN_LENGTH,
  type RegisterRequest,
} from "@eshop/shared/contracts";
import { IsEmail, Length, Matches, MaxLength } from "class-validator";
import {
  NormalizeEmail,
  NormalizePhone,
  Trim,
} from "@/api/auth/utils/transforms.js";

const E164_PHONE = /^\+[1-9]\d{6,14}$/;

export class RegisterDto implements RegisterRequest {
  @Trim()
  @Length(1, 100)
  name!: string;

  @NormalizeEmail()
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @NormalizePhone()
  @Matches(E164_PHONE)
  phone!: string;

  @Trim()
  @Length(1, 300)
  address!: string;

  @Length(PASSWORD_MIN_LENGTH, 128)
  password!: string;
}
