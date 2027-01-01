import { type ChildProcess, spawn } from "node:child_process";
import { once } from "node:events";
import { createWriteStream, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { findFreePort } from "./free-port.js";
import {
  createDatabaseUrl,
  type ServiceName,
  serviceNames,
} from "./service-names.js";
import { waitUntil } from "./wait-until.js";

const packageRoot = resolve(import.meta.dirname, "../..");
const logsFolder = resolve(packageRoot, "logs");
const START_TIMEOUT_MS = 60_000;
const UNUSED_URL = "http://localhost:9";

export const PHOTOS_BUCKET = "integration-tests-photos";
export const STRIPE_WEBHOOK_SECRET = "whsec_integration_tests";

export interface Infrastructure {
  kafkaBroker: string;
  postgresPort: number;
  s3Port: number;
}

export class Services {
  private readonly processes = new Map<ServiceName, ChildProcess>();

  private constructor(
    private readonly infrastructure: Infrastructure,
    private readonly ports: Record<ServiceName, number>,
  ) {}

  static async start(infrastructure: Infrastructure): Promise<Services> {
    mkdirSync(logsFolder, { recursive: true });
    const ports = Object.fromEntries(
      await Promise.all(
        serviceNames.map(async (name) => [name, await findFreePort()]),
      ),
    );
    const services = new Services(infrastructure, ports);
    await Promise.all(serviceNames.map((name) => services.startOne(name)));
    return services;
  }

  getUrl(name: ServiceName): string {
    return `http://localhost:${this.ports[name]}`;
  }

  async startOne(name: ServiceName): Promise<void> {
    const child = spawn(process.execPath, ["dist/main.js"], {
      cwd: resolve(packageRoot, "../backend", name),
      env: { PATH: process.env.PATH, ...this.createEnvironment(name) },
      stdio: ["ignore", "pipe", "pipe"],
    });
    const log = createWriteStream(resolve(logsFolder, `${name}.log`), {
      flags: "a",
    });
    child.stdout.pipe(log, { end: false });
    child.stderr.pipe(log, { end: false });
    this.processes.set(name, child);

    await waitUntil(() => this.checkReady(name), {
      description: `${name} to be ready, see integration-tests/logs/${name}.log`,
      timeoutMs: START_TIMEOUT_MS,
    });
  }

  async stopOne(name: ServiceName): Promise<void> {
    await this.sendSignal(name, "SIGTERM");
  }

  async killOne(name: ServiceName): Promise<void> {
    await this.sendSignal(name, "SIGKILL");
  }

  async stopAll(): Promise<void> {
    await Promise.all(
      [...this.processes.keys()].map((name) => this.stopOne(name)),
    );
  }

  private async sendSignal(
    name: ServiceName,
    signal: NodeJS.Signals,
  ): Promise<void> {
    const child = this.processes.get(name);
    if (!child || child.exitCode !== null || child.signalCode !== null) return;
    const exited = once(child, "exit");
    child.kill(signal);
    await exited;
  }

  private async checkReady(name: ServiceName): Promise<true | undefined> {
    const response = await fetch(`${this.getUrl(name)}/ready`).catch(
      () => undefined,
    );
    return response?.ok ? true : undefined;
  }

  private createEnvironment(name: ServiceName): Record<string, string> {
    const { kafkaBroker, postgresPort, s3Port } = this.infrastructure;
    return {
      PORT: String(this.ports[name]),
      DATABASE_URL: createDatabaseUrl(name, postgresPort),
      KAFKA_BROKERS: kafkaBroker,
      LOKI_URL: UNUSED_URL,
      CHAOS_ENABLED: "true",
      MONITORING_URL: this.getUrl("monitoring"),
      GATEWAY_URL: this.getUrl("gateway"),
      ORDERS_URL: this.getUrl("orders"),
      INVENTORY_URL: this.getUrl("inventory"),
      PAYMENTS_URL: this.getUrl("payments"),
      NOTIFICATIONS_URL: this.getUrl("notifications"),
      PROMETHEUS_URL: UNUSED_URL,
      STRIPE_SECRET_KEY: "sk_test_integration_tests",
      STRIPE_WEBHOOK_SECRET,
      STOREFRONT_URL: "http://localhost:4000",
      CONSOLE_URL: "http://localhost:4001",
      JWT_ACCESS_SECRET: "integration-tests-secret-32-characters",
      S3_BUCKET: PHOTOS_BUCKET,
      AWS_REGION: "eu-north-1",
      AWS_ACCESS_KEY_ID: "integration-tests",
      AWS_SECRET_ACCESS_KEY: "integration-tests",
      S3_ENDPOINT: `http://localhost:${s3Port}`,
      SHOP_EMAIL: "shop@scenario.invalid",
    };
  }
}
