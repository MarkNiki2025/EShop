import type { LoginRequest } from "@eshop/shared/contracts";
import { IsEmail, Length, MaxLength } from "class-validator";
import { NormalizeEmail } from "@/api/auth/utils/transforms.js";

export class LoginDto implements LoginRequest {
  @NormalizeEmail()
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @Length(1, 128)
  password!: string;
}
