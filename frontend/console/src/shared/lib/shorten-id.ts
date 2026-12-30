const SHORT_LENGTH = 8;

export function shortenId(id: string): string {
  return id.slice(0, SHORT_LENGTH);
}
