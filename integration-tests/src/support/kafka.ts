import confluentKafka from "@confluentinc/kafka-javascript";

const { Kafka, logLevel } = confluentKafka.KafkaJS;

export type Kafka = InstanceType<typeof Kafka>;

export function createKafka(broker: string): Kafka {
  return new Kafka({
    "broker.address.family": "v4",
    kafkaJS: {
      clientId: "integration-tests",
      brokers: [broker],
      logLevel: logLevel.ERROR,
    },
  });
}
