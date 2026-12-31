import { eventTopics } from "@eshop/shared/contracts";
import {
  getDeadLetterTopic,
  KAFKA_CLIENT,
  type KafkaClient,
} from "@eshop/shared/kafka";
import {
  Inject,
  Injectable,
  type OnApplicationShutdown,
  type OnModuleInit,
} from "@nestjs/common";
import {
  buildTopicLag,
  type GroupPosition,
  type PartitionEnd,
  parseCommittedOffset,
  type TopicLag,
} from "./kafka-offsets.domain.js";

const TOPICS = [...new Set(Object.values(eventTopics))];

@Injectable()
export class KafkaOffsetsService
  implements OnModuleInit, OnApplicationShutdown
{
  private readonly admin: ReturnType<KafkaClient["admin"]>;

  constructor(@Inject(KAFKA_CLIENT) kafka: KafkaClient) {
    this.admin = kafka.admin();
  }

  async onModuleInit(): Promise<void> {
    await this.admin.connect();
  }

  async onApplicationShutdown(): Promise<void> {
    await this.admin.disconnect();
  }

  async fetchTopicLags(): Promise<TopicLag[]> {
    const positions = await this.fetchGroupPositions();
    return Promise.all(
      TOPICS.map(async (name) =>
        buildTopicLag(
          { name, partitions: await this.fetchPartitions(name) },
          positions,
        ),
      ),
    );
  }

  async fetchDeadLetterPartitions(): Promise<Map<string, PartitionEnd[]>> {
    const partitions = await Promise.all(
      TOPICS.map(
        async (topic) =>
          [
            topic,
            await this.fetchPartitions(getDeadLetterTopic(topic)),
          ] as const,
      ),
    );
    return new Map(partitions);
  }

  private async fetchPartitions(topic: string): Promise<PartitionEnd[]> {
    const offsets = await this.admin.fetchTopicOffsets(topic);
    return offsets
      .map(({ partition, low, high }) => ({
        partition,
        startOffset: low,
        endOffset: high,
      }))
      .sort((first, second) => first.partition - second.partition);
  }

  private async fetchGroupPositions(): Promise<GroupPosition[]> {
    const { groups } = await this.admin.listGroups();
    const groupIds = groups.map(({ groupId }) => groupId);
    if (groupIds.length === 0) return [];

    const positions = await Promise.all([
      ...groupIds.map((groupId) => this.fetchCommittedPositions(groupId)),
      this.fetchAssignedPositions(groupIds),
    ]);
    return positions.flat();
  }

  private async fetchCommittedPositions(
    groupId: string,
  ): Promise<GroupPosition[]> {
    const topics = await this.admin.fetchOffsets({ groupId });
    return topics.flatMap(({ topic, partitions }) =>
      partitions.map(({ partition, offset }) => ({
        groupId,
        topic,
        partition,
        committedOffset: parseCommittedOffset(offset),
      })),
    );
  }

  private async fetchAssignedPositions(
    groupIds: string[],
  ): Promise<GroupPosition[]> {
    const { groups } = await this.admin.describeGroups(groupIds);
    return groups.flatMap(({ groupId, members }) =>
      members.flatMap(({ assignment }) =>
        (assignment?.topicPartitions ?? []).map(({ topic, partition }) => ({
          groupId,
          topic,
          partition,
          committedOffset: null,
        })),
      ),
    );
  }
}
