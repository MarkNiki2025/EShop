import { randomUUID } from "node:crypto";
import { setTimeout } from "node:timers/promises";
import {
  type AppEvent,
  type ChaosSettings,
  type ChaosState,
  calmChaosSettings,
  chaosStateSchema,
  createScenarioEmail,
  eventTopics,
  scenarioProducts,
} from "@eshop/shared/contracts";
import pg from "pg";
import Stripe from "stripe";
import { inject } from "vitest";
import { EventLog } from "./event-log.js";
import { createKafka, type Kafka } from "./kafka.js";
import { createDatabaseUrl, type ServiceName } from "./service-names.js";
import { Services, STRIPE_WEBHOOK_SECRET } from "./services.js";
import { waitUntil } from "./wait-until.js";

const SETTINGS_REFRESH_MS = 3_000;
const LONGEST_PAYMENT_DELAY_MS = 600_000;

export const [plentyProduct, limitedProduct] = scenarioProducts;

export interface OrderedItem {
  productId: string;
  quantity: number;
}

export class Shop {
  private readonly databases = new Map<ServiceName, pg.Pool>();
  private readonly producer: ReturnType<Kafka["producer"]>;
  private readonly admin: ReturnType<Kafka["admin"]>;

  private constructor(
    readonly services: Services,
    readonly events: EventLog,
    kafka: Kafka,
    private readonly postgresPort: number,
  ) {
    this.producer = kafka.producer({ kafkaJS: { acks: -1 } });
    this.admin = kafka.admin();
  }

  static async open(): Promise<Shop> {
    const infrastructure = {
      kafkaBroker: inject("kafkaBroker"),
      postgresPort: inject("postgresPort"),
      s3Port: inject("s3Port"),
    };
    const kafka = createKafka(infrastructure.kafkaBroker);
    const shop = new Shop(
      await Services.start(infrastructure),
      new EventLog(kafka),
      kafka,
      infrastructure.postgresPort,
    );
    await Promise.all([
      shop.producer.connect(),
      shop.admin.connect(),
      shop.events.start(),
    ]);
    await shop.waitForProducts();
    await shop.changeChaos({});
    return shop;
  }

  async close(): Promise<void> {
    await this.services.stopAll();
    await Promise.all([
      this.producer.disconnect(),
      this.admin.disconnect(),
      this.events.stop(),
      ...[...this.databases.values()].map((pool) => pool.end()),
    ]);
  }

  async placeOrder(item: OrderedItem): Promise<string> {
    const command = this.createOrderCommand(item);
    await this.publish(command);
    return command.payload.orderId;
  }

  async placeUnpaidOrder(item: OrderedItem): Promise<string> {
    await this.changeChaos({ paymentDelayMs: LONGEST_PAYMENT_DELAY_MS });
    const orderId = await this.placeOrder(item);
    await this.events.waitForEvent(orderId, "PaymentLinkCreated");
    await this.changeChaos({});
    return orderId;
  }

  createOrderCommand(item: OrderedItem): AppEvent<"CreateOrder"> {
    const orderId = randomUUID();
    return {
      id: randomUUID(),
      type: "CreateOrder",
      version: 1,
      occurredAt: new Date().toISOString(),
      correlationId: randomUUID(),
      causationId: null,
      payload: {
        orderId,
        items: [item],
        customer: {
          name: "Test customer",
          email: createScenarioEmail(orderId),
          phone: "+380000000000",
          address: "Test address",
        },
      },
    };
  }

  async publish(event: AppEvent): Promise<void> {
    await this.publishRaw({
      topic: eventTopics[event.type],
      key: readKey(event),
      value: JSON.stringify(event),
    });
  }

  async publishRaw({
    topic,
    ...message
  }: {
    topic: string;
    key: string;
    value: string;
  }): Promise<void> {
    await this.producer.send({ topic, messages: [message] });
  }

  async changeChaos(changes: Partial<ChaosSettings>): Promise<void> {
    await this.requestMonitoring("/chaos/settings", {
      method: "PUT",
      body: JSON.stringify({ ...calmChaosSettings, ...changes }),
    });
    await setTimeout(SETTINGS_REFRESH_MS);
  }

  async startScenario(orderCount: number): Promise<void> {
    await this.requestMonitoring("/chaos/runs", {
      method: "POST",
      body: JSON.stringify({ orderCount }),
    });
  }

  async readScenario(): Promise<ChaosState> {
    const response = await this.requestMonitoring("/chaos", {});
    return chaosStateSchema.parse(await response.json());
  }

  async sendStripePayment(sessionId: string): Promise<void> {
    const payload = JSON.stringify({
      id: `evt_${randomUUID()}`,
      object: "event",
      type: "checkout.session.completed",
      data: {
        object: {
          id: sessionId,
          object: "checkout.session",
          payment_status: "paid",
          metadata: {},
        },
      },
    });
    const signature = Stripe.webhooks.generateTestHeaderString({
      payload,
      secret: STRIPE_WEBHOOK_SECRET,
    });
    const url = `${this.services.getUrl("payments")}/webhooks/stripe`;
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "stripe-signature": signature,
      },
      body: payload,
    });
    if (!response.ok) throw new Error(`Webhook answered ${response.status}`);
  }

  async query<Row extends pg.QueryResultRow>(
    name: ServiceName,
    sql: string,
    values: unknown[] = [],
  ): Promise<Row[]> {
    const { rows } = await this.getDatabase(name).query<Row>(sql, values);
    return rows;
  }

  async readStock(productId: string): Promise<number> {
    const [product] = await this.query<{ stock: number }>(
      "inventory",
      `SELECT stock FROM products WHERE id = $1`,
      [productId],
    );
    if (!product) throw new Error(`No product ${productId}`);
    return product.stock;
  }

  async waitUntilEverythingIsRead(groupId: ServiceName): Promise<void> {
    await waitUntil(
      async () => ((await this.hasUnreadMessages(groupId)) ? undefined : true),
      { description: `${groupId} to read every message` },
    );
  }

  private async hasUnreadMessages(groupId: string): Promise<boolean> {
    const committed = await this.admin.fetchOffsets({ groupId });
    const unread = await Promise.all(
      committed.map(async ({ topic, partitions }) => {
        const ends = await this.admin.fetchTopicOffsets(topic);
        return partitions.some(({ partition, offset }) => {
          const end = ends.find(
            (candidate) => candidate.partition === partition,
          );
          return Math.max(Number(offset), 0) < Number(end?.high ?? 0);
        });
      }),
    );
    return unread.includes(true);
  }

  private async requestMonitoring(
    path: string,
    options: RequestInit,
  ): Promise<Response> {
    const response = await fetch(
      `${this.services.getUrl("monitoring")}${path}`,
      {
        headers: { "content-type": "application/json" },
        ...options,
      },
    );
    if (!response.ok) {
      throw new Error(`monitoring answered ${response.status} to ${path}`);
    }
    return response;
  }

  private async waitForProducts(): Promise<void> {
    await waitUntil(
      async () => {
        const copies = await this.query(
          "orders",
          "SELECT id FROM product_copies",
        );
        return copies.length >= scenarioProducts.length ? true : undefined;
      },
      { description: "orders to know the products" },
    );
  }

  private getDatabase(name: ServiceName): pg.Pool {
    const existing = this.databases.get(name);
    if (existing) return existing;
    const pool = new pg.Pool({
      connectionString: createDatabaseUrl(name, this.postgresPort),
      max: 2,
    });
    this.databases.set(name, pool);
    return pool;
  }
}

function readKey({ payload }: AppEvent): string {
  if ("orderId" in payload) return payload.orderId;
  return "productId" in payload ? payload.productId : payload.id;
}
