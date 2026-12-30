import { describe, expect, it } from "vitest";
import { getStatusesBefore } from "@/internal/order-status/order-status.domain.js";

describe("getStatusesBefore", () => {
  it("does not let a late StockReserved replace the payment status", () => {
    expect(getStatusesBefore("reserved")).toEqual(["created"]);
  });

  it("lets payment replace created when StockReserved is late", () => {
    expect(getStatusesBefore("payment")).toEqual(["created", "reserved"]);
  });

  it("never replaces a confirmed or cancelled order", () => {
    expect(getStatusesBefore("confirmed")).not.toContain("cancelled");
    expect(getStatusesBefore("cancelled")).not.toContain("confirmed");
  });
});
