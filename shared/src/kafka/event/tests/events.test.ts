import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { BrokenMessageError } from "@/kafka/event/broken-message.error.js";
import { createEvent } from "@/kafka/event/create-event.js";
import { runWithEvent } from "@/kafka/event/event-context.js";
import { parseEvent, parseMessage } from "@/kafka/event/parse-event.js";

const createReserved = () =>
  createEvent(
    "StockReserved",
    { orderId: randomUUID() },
    { correlationId: "request-1" },
  );

describe("parseEvent", () => {
  it("returns a valid event unchanged", () => {
    const event = createReserved();
    expect(parseEvent(JSON.parse(JSON.stringify(event)))).toEqual(event);
  });

  it("rejects an unknown version", () => {
    expect(() => parseEvent({ ...createReserved(), version: 2 })).toThrow(
      'Unknown version 2 of event type "StockReserved"',
    );
  });

  it("rejects a payload that does not match the schema", () => {
    expect(() => parseEvent({ ...createReserved(), payload: {} })).toThrow();
  });
});

describe("parseMessage", () => {
  it.each([
    ["an empty message", null],
    ["text that is not JSON", "{broken"],
    ["JSON that is not an event", "{}"],
    ["an unknown version", JSON.stringify({ ...createReserved(), version: 2 })],
    ["a wrong payload", JSON.stringify({ ...createReserved(), payload: {} })],
  ])("reports %s as broken", (_, text) => {
    const value = text === null ? null : Buffer.from(text);
    expect(() => parseMessage(value)).toThrow(BrokenMessageError);
  });
});

describe("OrderCancelled versions", () => {
  const orderId = randomUUID();
  const reason = "PAYMENT_TIMEOUT";
  const customer = { name: "Олена", email: "olena@example.test" };
  const createCancelled = () =>
    createEvent(
      "OrderCancelled",
      { orderId, reason, customer },
      { correlationId: "request-1" },
    );
  const createOldCancelled = () => ({
    ...createCancelled(),
    version: 1,
    payload: { orderId, reason },
  });

  it("creates the current version", () => {
    expect(createCancelled().version).toBe(2);
  });

  it("reads version 2 with the customer", () => {
    const event = createCancelled();
    expect(parseMessage(Buffer.from(JSON.stringify(event)))).toEqual(event);
  });

  it("reads version 1 as version 2 without a customer", () => {
    const old = createOldCancelled();
    expect(parseMessage(Buffer.from(JSON.stringify(old)))).toEqual({
      ...old,
      version: 2,
      payload: { orderId, reason, customer: null },
    });
  });

  it("does not change version 1 that still waits in the outbox", () => {
    const old = createOldCancelled();
    expect(parseEvent(old)).toEqual(old);
  });
});

describe("createEvent", () => {
  it("links the new event to the one being processed", async () => {
    const cause = createReserved();
    const orderId = cause.payload.orderId;
    const next = await runWithEvent(cause, async () =>
      createEvent("StockReserved", { orderId }),
    );
    expect(next.correlationId).toBe("request-1");
    expect(next.causationId).toBe(cause.id);
  });

  it("keeps a saved cause when no event is being processed", () => {
    const causationId = randomUUID();
    const event = createEvent(
      "StockReserved",
      { orderId: randomUUID() },
      { correlationId: "request-1", causationId },
    );
    expect(event.causationId).toBe(causationId);
  });

  it("refuses to lose the correlationId", () => {
    expect(() =>
      createEvent("StockReserved", { orderId: randomUUID() }),
    ).toThrow("needs a correlationId");
  });
});

describe("PaymentRequested versions", () => {
  it("reads version 1 as a real payment", () => {
    const { payload, ...envelope } = createEvent(
      "PaymentRequested",
      {
        orderId: crypto.randomUUID(),
        paymentId: crypto.randomUUID(),
        amount: 100,
        isSimulated: true,
      },
      { correlationId: "test" },
    );
    const { isSimulated: _, ...oldPayload } = payload;
    const old = { ...envelope, version: 1, payload: oldPayload };
    expect(parseMessage(Buffer.from(JSON.stringify(old)))).toMatchObject({
      version: 2,
      payload: { ...oldPayload, isSimulated: false },
    });
  });
});

describe("CreateProduct versions", () => {
  const command = createEvent(
    "CreateProduct",
    {
      productId: randomUUID(),
      name: "Keyboard",
      category: "peripherals",
      price: 100,
      stock: 1,
      imageUrl: `/products/photos/${randomUUID()}`,
    },
    { correlationId: "test" },
  );

  it("reads an uploaded photo in version 2", () => {
    expect(parseEvent(command)).toEqual(command);
  });

  it("reads version 1 as version 2", () => {
    const payload = { ...command.payload, imageUrl: "/photos/keyboard.jpg" };
    const old = { ...command, version: 1, payload };
    expect(parseMessage(Buffer.from(JSON.stringify(old)))).toMatchObject({
      version: 2,
      payload,
    });
  });

  it("does not accept an uploaded photo in version 1", () => {
    expect(() => parseEvent({ ...command, version: 1 })).toThrow();
  });
});

describe("ProductChanged versions", () => {
  it("reads version 1 as a product without a known category", () => {
    const { payload, ...envelope } = createEvent(
      "ProductChanged",
      {
        id: randomUUID(),
        name: "Keyboard",
        imageUrl: null,
        price: 100,
        available: 1,
        category: "peripherals",
      },
      { correlationId: "test" },
    );
    const { category: _, ...oldPayload } = payload;
    const old = { ...envelope, version: 1, payload: oldPayload };
    expect(parseMessage(Buffer.from(JSON.stringify(old)))).toMatchObject({
      version: 2,
      payload: { ...oldPayload, category: "other" },
    });
  });
});
