import { describe, expect, it } from "vitest";
import { loginRequestSchema, registerRequestSchema } from "@/contracts/auth.js";

const registration = {
  name: "Olena",
  email: " Olena@Example.com ",
  phone: "+380501234567",
  address: "Kyiv, 1 Example St",
  password: "a".repeat(8),
};

describe("auth requests", () => {
  it("use the same email form for registration and login", () => {
    const { email } = registerRequestSchema.parse(registration);

    expect(email).toBe("olena@example.com");
    expect(
      loginRequestSchema.parse({ email: "OLENA@example.com", password: "a" })
        .email,
    ).toBe(email);
  });

  it("reject a new password shorter than 8 characters", () => {
    const request = { ...registration, password: "a".repeat(7) };

    expect(registerRequestSchema.safeParse(request).success).toBe(false);
  });
});
