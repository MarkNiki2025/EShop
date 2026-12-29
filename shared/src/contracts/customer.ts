import { z } from "zod";

const PHONE_SEPARATORS = /[\s()-]/g;

export const customerSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().pipe(z.email().max(254)),
  phone: z
    .string()
    .transform((phone) => phone.replace(PHONE_SEPARATORS, ""))
    .pipe(z.e164()),
  address: z.string().trim().min(1).max(300),
});

export type CustomerInput = z.input<typeof customerSchema>;
export type Customer = z.infer<typeof customerSchema>;
