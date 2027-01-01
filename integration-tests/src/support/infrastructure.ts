import { execFile } from "node:child_process";
import { resolve } from "node:path";
import { promisify } from "node:util";
import { eventTopics } from "@eshop/shared/contracts";
import { GenericContainer, Wait } from "testcontainers";
import type { TestProject } from "vitest/node";
import { findFreePort } from "./free-port.js";
import { createKafka } from "./kafka.js";
import { createDatabaseUrl, serviceNames } from "./service-names.js";
import { PHOTOS_BUCKET } from "./services.js";

const run = promisify(execFile);
const repositoryRoot = resolve(import.meta.dirname, "../../..");
const KAFKA_PORT = 9092;
const POSTGRES_PORT = 5432;
const S3_PORT = 9090;
const PARTITION_COUNT = 6;

declare module "vitest" {
  export interface ProvidedContext {
    kafkaBroker: string;
    postgresPort: number;
    s3Port: number;
  }
}

export default async function startInfrastructure({
  provide,
}: TestProject): Promise<() => Promise<void>> {
  const [postgres, kafka, s3] = await Promise.all([
    startPostgres(),
    startKafka(),
    startS3(),
  ]);
  const postgresPort = postgres.getMappedPort(POSTGRES_PORT);
  const kafkaBroker = `localhost:${kafka.getMappedPort(KAFKA_PORT)}`;
  await Promise.all([applyMigrations(postgresPort), createTopics(kafkaBroker)]);

  provide("kafkaBroker", kafkaBroker);
  provide("postgresPort", postgresPort);
  provide("s3Port", s3.getMappedPort(S3_PORT));
  return async () => {
    await Promise.all([postgres.stop(), kafka.stop(), s3.stop()]);
  };
}

async function startPostgres() {
  return new GenericContainer("postgres:18.7")
    .withEnvironment({
      POSTGRES_USER: "postgres",
      POSTGRES_PASSWORD: "postgres",
      SERVICES_DB_PASSWORD: "eshop",
    })
    .withCopyFilesToContainer([
      {
        source: resolve(
          repositoryRoot,
          "docker/postgres/create-service-databases.sh",
        ),
        target: "/docker-entrypoint-initdb.d/create-service-databases.sh",
      },
    ])
    .withExposedPorts(POSTGRES_PORT)
    .withWaitStrategy(
      Wait.forLogMessage("database system is ready to accept connections", 2),
    )
    .start();
}

async function startKafka() {
  const port = await findFreePort();
  return new GenericContainer("apache/kafka:4.4.0")
    .withEnvironment({
      KAFKA_NODE_ID: "1",
      KAFKA_PROCESS_ROLES: "broker,controller",
      KAFKA_CONTROLLER_QUORUM_VOTERS: "1@localhost:9094",
      KAFKA_CONTROLLER_LISTENER_NAMES: "CONTROLLER",
      KAFKA_LISTENERS: `HOST://:${KAFKA_PORT},CONTROLLER://:9094`,
      KAFKA_ADVERTISED_LISTENERS: `HOST://localhost:${port}`,
      KAFKA_LISTENER_SECURITY_PROTOCOL_MAP:
        "HOST:PLAINTEXT,CONTROLLER:PLAINTEXT",
      KAFKA_INTER_BROKER_LISTENER_NAME: "HOST",
      KAFKA_AUTO_CREATE_TOPICS_ENABLE: "false",
      KAFKA_OFFSETS_TOPIC_REPLICATION_FACTOR: "1",
      KAFKA_TRANSACTION_STATE_LOG_REPLICATION_FACTOR: "1",
      KAFKA_TRANSACTION_STATE_LOG_MIN_ISR: "1",
      KAFKA_GROUP_INITIAL_REBALANCE_DELAY_MS: "0",
      KAFKA_HEAP_OPTS: "-Xms256m -Xmx512m",
    })
    .withExposedPorts({ container: KAFKA_PORT, host: port })
    .withWaitStrategy(Wait.forLogMessage("Kafka Server started"))
    .start();
}

async function startS3() {
  return new GenericContainer("adobe/s3mock:5.2.3")
    .withEnvironment({
      COM_ADOBE_TESTING_S3MOCK_STORE_INITIAL_BUCKETS: PHOTOS_BUCKET,
    })
    .withExposedPorts(S3_PORT)
    .withWaitStrategy(Wait.forHttp("/favicon.ico", S3_PORT))
    .start();
}

async function applyMigrations(postgresPort: number): Promise<void> {
  await Promise.all(
    serviceNames.map((name) =>
      run("pnpm", ["run", "migrate:deploy"], {
        cwd: resolve(repositoryRoot, "backend", name),
        env: {
          ...process.env,
          DATABASE_URL: createDatabaseUrl(name, postgresPort),
        },
      }),
    ),
  );
}

async function createTopics(broker: string): Promise<void> {
  const admin = createKafka(broker).admin();
  await admin.connect();
  const topics = [...new Set(Object.values(eventTopics))];
  await admin.createTopics({
    topics: topics.flatMap((topic) => [
      { topic, numPartitions: PARTITION_COUNT, replicationFactor: 1 },
      { topic: `${topic}.dlq`, numPartitions: 1, replicationFactor: 1 },
    ]),
  });
  await admin.disconnect();
}
