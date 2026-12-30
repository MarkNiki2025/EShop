import type { KafkaMessage, KafkaMessagesPage } from "@eshop/shared/contracts";
import type { InfiniteData } from "@tanstack/react-query";

const MAX_FIRST_PAGE_LENGTH = 2_000;

export type MessagePages = InfiniteData<KafkaMessagesPage, number | undefined>;

export function getNewestPosition({ pages }: MessagePages): number | undefined {
  return pages[0]?.messages[0]?.position;
}

export function addNewerMessages(
  data: MessagePages,
  newer: KafkaMessage[],
): MessagePages {
  const [firstPage, ...olderPages] = data.pages;
  if (!firstPage) {
    return data;
  }

  const byPosition = new Map(
    [...firstPage.messages, ...newer].map((message) => [
      message.position,
      message,
    ]),
  );
  const messages = [...byPosition.values()].sort(
    (first, second) => second.position - first.position,
  );

  if (messages.length > MAX_FIRST_PAGE_LENGTH) {
    return {
      pages: [
        { messages: messages.slice(0, MAX_FIRST_PAGE_LENGTH), hasMore: true },
      ],
      pageParams: data.pageParams.slice(0, 1),
    };
  }
  return { ...data, pages: [{ ...firstPage, messages }, ...olderPages] };
}
