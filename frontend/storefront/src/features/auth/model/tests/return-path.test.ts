import { describe, expect, it } from "vitest";
import { getReturnPath } from "@/features/auth/model/return-path";

describe("getReturnPath", () => {
  it.each([
    { next: "/checkout", path: "/checkout" },
    { next: "/orders/1?from=mail", path: "/orders/1?from=mail" },
    { next: undefined, path: "/" },
    { next: ["/cart", "/orders"], path: "/" },
    { next: "https://evil.example/login", path: "/" },
    { next: "//evil.example", path: "/" },
    { next: "/\\evil.example", path: "/" },
    { next: "javascript:alert(1)", path: "/" },
  ])("turns $next into $path", ({ next, path }) => {
    expect(getReturnPath(next)).toBe(path);
  });
});
