const DEAD_LETTER_SUFFIX = ".dlq";

export function getDeadLetterTopic(topic: string): string {
  return `${topic}${DEAD_LETTER_SUFFIX}`;
}

export function findOriginalTopic(topic: string): string | null {
  return topic.endsWith(DEAD_LETTER_SUFFIX)
    ? topic.slice(0, -DEAD_LETTER_SUFFIX.length)
    : null;
}
