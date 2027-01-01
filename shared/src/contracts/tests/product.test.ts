import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { productImageUrls } from "@/contracts/product.js";

const gatewayFolder = new URL("../../../../backend/gateway", import.meta.url);

describe("product images", () => {
  it.each(productImageUrls)("has the file %s in gateway", (path) => {
    expect(existsSync(`${gatewayFolder.pathname}${path}`)).toBe(true);
  });
});
