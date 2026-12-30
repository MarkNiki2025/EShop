import type { Customer } from "@eshop/shared/contracts";
import { IsEmail, Length, Matches, MaxLength } from "class-validator";
import { NormalizeEmail, NormalizePhone, Trim } from "./transforms.js";

const E164_PHONE = /^\+[1-9]\d{6,14}$/;

export class CustomerDto implements Customer {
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
}
