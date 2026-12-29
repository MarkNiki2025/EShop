import confluentKafka from "@confluentinc/kafka-javascript";
import { Logger } from "@nestjs/common";

type KafkaLogger = NonNullable<
  NonNullable<
    NonNullable<
      ConstructorParameters<typeof confluentKafka.KafkaJS.Kafka>[0]
    >["kafkaJS"]
  >["logger"]
>;

export type KafkaClient = InstanceType<typeof confluentKafka.KafkaJS.Kafka>;

export const KAFKA_CLIENT = Symbol("KAFKA_CLIENT");

function createKafkaLogger(): KafkaLogger {
  const logger = new Logger("Kafka");
  const kafkaLogger: KafkaLogger = {
    info: (message) => logger.debug(message),
    error: (message) => logger.error(message),
    warn: (message) => logger.warn(message),
    debug: (message) => logger.verbose(message),
    namespace: () => kafkaLogger,
    setLogLevel: () => undefined,
  };
  return kafkaLogger;
}

export function createKafkaClient(
  clientId: string,
  brokers: string[],
): KafkaClient {
  return new confluentKafka.KafkaJS.Kafka({
    "broker.address.family": "v4",
    kafkaJS: { clientId, brokers, logger: createKafkaLogger() },
  });
}
