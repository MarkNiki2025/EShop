import { randomUUID } from "node:crypto";
import type { CreateProductRequest } from "@eshop/shared/contracts";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Operator } from "@/support/operator.js";
import { Shop } from "@/support/shop.js";

const newProduct: CreateProductRequest = {
  name: "Test keyboard",
  category: "peripherals",
  price: 129_900,
  stock: 5,
  imageUrl: "/photos/keyboard.jpg",
};

let shop: Shop;
let operator: Operator;

beforeAll(async () => {
  shop = await Shop.open();
  operator = await Operator.signIn(shop);
});

afterAll(async () => {
  await shop?.close();
});

describe("product management", () => {
  it("adds a product that a customer can order", async () => {
    const productId = await operator.createProduct(newProduct);

    const { stock, ...details } = newProduct;
    expect(await operator.waitForProduct(productId)).toMatchObject({
      ...details,
      available: stock,
      lastStockChange: null,
    });
    await shop.waitUntilEverythingIsRead("orders");
    const orderId = await shop.placeOrder({ productId, quantity: 2 });
    await shop.events.waitForEvent(orderId, "StockReserved");
    expect(await shop.readStock(productId)).toBe(3);
  });

  it("adds one product when the same request comes twice", async () => {
    const key = randomUUID();
    const responses = [
      await operator.requestProduct(newProduct, key),
      await operator.requestProduct(newProduct, key),
    ];

    expect(responses.map(({ status }) => status)).toEqual([202, 202]);
    await shop.events.waitForEvent(key, "ProductChanged");
    await shop.waitUntilEverythingIsRead("inventory");
    await shop.waitUntilEverythingIsRead("gateway");
    expect(
      shop.events
        .readEvents(key)
        .filter(({ type }) => type === "ProductChanged"),
    ).toHaveLength(1);
  });

  it("adds and writes off units", async () => {
    const productId = await operator.createProduct(newProduct);
    await operator.waitForProduct(productId);

    await operator.changeStock({ productId, change: 4 });
    await operator.waitForProduct(
      productId,
      ({ available }) => available === 9,
    );
    await operator.changeStock({ productId, change: -9 });
    const product = await operator.waitForProduct(
      productId,
      ({ available }) => available === 0,
    );

    expect(product.lastStockChange).toEqual({ change: -9, status: "applied" });
    expect(await shop.readStock(productId)).toBe(0);
  });

  it("changes the stock once when the request and the command come twice", async () => {
    const productId = await operator.createProduct(newProduct);
    await operator.waitForProduct(productId);
    const request = { productId, change: 3, idempotencyKey: randomUUID() };

    await operator.changeStock(request);
    await operator.changeStock(request);
    const command = await shop.events.waitForEvent(productId, "ChangeStock");
    await shop.publish(command);
    await operator.waitForProduct(
      productId,
      ({ available }) => available === 8,
    );
    await shop.waitUntilEverythingIsRead("inventory");

    expect(await shop.readStock(productId)).toBe(8);
  });

  it("rejects a write-off when the units are already gone", async () => {
    const productId = await operator.createProduct(newProduct);
    await operator.waitForProduct(productId);
    await shop.services.stopOne("inventory");

    await operator.changeStock({ productId, change: -3 });
    await operator.changeStock({ productId, change: -4 });
    await shop.services.startOne("inventory");

    const product = await operator.waitForProduct(
      productId,
      ({ lastStockChange }) => lastStockChange?.status === "rejected",
    );
    expect(product.available).toBe(2);
    expect(await shop.readStock(productId)).toBe(2);
  });

  it("refuses wrong requests at once", async () => {
    const productId = await operator.createProduct(newProduct);
    await operator.waitForProduct(productId);

    const responses = await Promise.all([
      operator.changeStock({ productId, change: -6 }),
      operator.changeStock({ productId, change: 0 }),
      operator.changeStock({ productId: randomUUID(), change: 1 }),
      operator.requestProduct({ ...newProduct, price: 0 }, randomUUID()),
    ]);

    expect(responses.map(({ status }) => status)).toEqual([400, 400, 404, 400]);
  });
});
