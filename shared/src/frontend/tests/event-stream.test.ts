import { liveUpdateSchemas } from "@eshop/shared/contracts";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { connectEventStream } from "../event-stream";

const productId = "b7a1f0de-2c3b-4c1e-8a57-6f1d2e3c4b5a";

class FakeEventSource extends EventTarget {
  static readonly CLOSED = 2;
  static instances: FakeEventSource[] = [];

  readyState = 0;
  onopen: (() => void) | null = null;
  onerror: (() => void) | null = null;

  constructor() {
    super();
    FakeEventSource.instances.push(this);
  }

  open() {
    this.readyState = 1;
    this.onopen?.();
  }

  fail(readyState: number) {
    this.readyState = readyState;
    this.onerror?.();
  }

  close() {
    this.readyState = FakeEventSource.CLOSED;
  }
}

class FakeDocument extends EventTarget {
  hidden = false;

  setHidden(hidden: boolean) {
    this.hidden = hidden;
    this.dispatchEvent(new Event("visibilitychange"));
  }
}

let page: FakeDocument;

function start() {
  const callbacks = {
    onStock: vi.fn(),
    onStatus: vi.fn(),
    onOpen: vi.fn(),
    onLost: vi.fn(),
    beforeReconnect: vi.fn(async () => {}),
  };
  const disconnect = connectEventStream({
    url: "http://localhost/live-updates",
    schemas: liveUpdateSchemas,
    handlers: {
      "product.added": vi.fn(),
      "product.stock": callbacks.onStock,
      "order.status": callbacks.onStatus,
    },
    onOpen: callbacks.onOpen,
    onLost: callbacks.onLost,
    beforeReconnect: callbacks.beforeReconnect,
  });
  return { ...callbacks, disconnect };
}

function latestSource() {
  const source = FakeEventSource.instances.at(-1);
  if (!source) {
    throw new Error("No connection was opened");
  }
  return source;
}

describe("connectEventStream", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("EventSource", FakeEventSource);
    FakeEventSource.instances = [];
    page = new FakeDocument();
    vi.stubGlobal("document", page);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("opens a new connection after the server closes it and reports it", async () => {
    const { onOpen, onLost } = start();
    latestSource().open();

    latestSource().fail(FakeEventSource.CLOSED);
    expect(onLost).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1_000);
    latestSource().open();

    expect(FakeEventSource.instances).toHaveLength(2);
    expect(onOpen).toHaveBeenCalledTimes(2);
  });

  it("does not open a second connection while the browser reconnects itself", async () => {
    const { onLost } = start();

    latestSource().fail(0);
    await vi.advanceTimersByTimeAsync(60_000);

    expect(onLost).toHaveBeenCalledTimes(1);
    expect(FakeEventSource.instances).toHaveLength(1);
  });

  it("waits longer after every failure and starts over after success", async () => {
    start();

    latestSource().fail(FakeEventSource.CLOSED);
    await vi.advanceTimersByTimeAsync(1_000);
    latestSource().fail(FakeEventSource.CLOSED);
    await vi.advanceTimersByTimeAsync(1_999);
    expect(FakeEventSource.instances).toHaveLength(2);
    await vi.advanceTimersByTimeAsync(1);
    expect(FakeEventSource.instances).toHaveLength(3);

    latestSource().open();
    latestSource().fail(FakeEventSource.CLOSED);
    await vi.advanceTimersByTimeAsync(1_000);
    expect(FakeEventSource.instances).toHaveLength(4);
  });

  it("does not reconnect after disconnect", async () => {
    const { disconnect } = start();

    latestSource().fail(FakeEventSource.CLOSED);
    disconnect();
    await vi.advanceTimersByTimeAsync(60_000);

    expect(FakeEventSource.instances).toHaveLength(1);
  });

  it("does not reconnect when disconnected during the session check", async () => {
    const { disconnect, beforeReconnect } = start();
    beforeReconnect.mockImplementation(async () => disconnect());

    latestSource().fail(FakeEventSource.CLOSED);
    await vi.advanceTimersByTimeAsync(60_000);

    expect(beforeReconnect).toHaveBeenCalledTimes(1);
    expect(FakeEventSource.instances).toHaveLength(1);
  });

  it("frees the connection while the tab is hidden and opens it again", async () => {
    const { beforeReconnect, onLost } = start();
    latestSource().open();

    page.setHidden(true);
    expect(latestSource().readyState).toBe(FakeEventSource.CLOSED);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(FakeEventSource.instances).toHaveLength(1);

    page.setHidden(false);
    page.setHidden(true);
    page.setHidden(false);
    await vi.advanceTimersByTimeAsync(0);
    expect(FakeEventSource.instances).toHaveLength(2);
    expect(beforeReconnect).toHaveBeenCalled();
    expect(onLost).not.toHaveBeenCalled();
  });

  it("does not retry a failed connection in a hidden tab", async () => {
    start();
    latestSource().fail(FakeEventSource.CLOSED);

    page.setHidden(true);
    await vi.advanceTimersByTimeAsync(60_000);

    expect(FakeEventSource.instances).toHaveLength(1);
  });

  it("waits for a tab opened in the background to become visible", async () => {
    page.hidden = true;
    start();
    expect(FakeEventSource.instances).toHaveLength(0);

    page.setHidden(false);
    await vi.advanceTimersByTimeAsync(0);
    expect(FakeEventSource.instances).toHaveLength(1);
  });

  it("passes on valid updates and skips broken ones", () => {
    const { onStock } = start();
    const send = (data: string) =>
      latestSource().dispatchEvent(new MessageEvent("product.stock", { data }));

    send("not json");
    send(JSON.stringify({ productId, available: -1 }));
    send(JSON.stringify({ productId, available: 4 }));

    expect(onStock.mock.calls).toEqual([[{ productId, available: 4 }]]);
  });
});
