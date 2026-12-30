import type { KafkaMessage, KafkaMessagesPage } from "@eshop/shared/contracts";

const MAX_PAGES = 10;

export async function loadNewerMessages(
  newestPosition: number,
  loadPageAfter: (position: number) => Promise<KafkaMessagesPage>,
): Promise<KafkaMessage[] | undefined> {
  const newer: KafkaMessage[] = [];
  let position = newestPosition;

  for (let pageNumber = 0; pageNumber < MAX_PAGES; pageNumber += 1) {
    const { messages, hasMore } = await loadPageAfter(position);
    newer.push(...messages);
    position = messages[0]?.position ?? position;
    if (!hasMore) {
      return newer;
    }
  }
  return undefined;
}
