import { z } from "zod";
import { customerSchema } from "@/contracts/customer.js";

export const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_MAX_LENGTH = 128;

const accountEmailSchema = customerSchema.shape.email.transform((email) =>
  email.toLowerCase(),
);

export const registerRequestSchema = customerSchema.extend({
  email: accountEmailSchema,
  password: z.string().min(PASSWORD_MIN_LENGTH).max(PASSWORD_MAX_LENGTH),
});

export const loginRequestSchema = z.object({
  email: accountEmailSchema,
  password: z.string().min(1).max(PASSWORD_MAX_LENGTH),
});

export type RegisterRequestInput = z.input<typeof registerRequestSchema>;
export type RegisterRequest = z.infer<typeof registerRequestSchema>;
export type LoginRequest = z.infer<typeof loginRequestSchema>;
