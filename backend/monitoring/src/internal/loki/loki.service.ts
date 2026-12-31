import { Injectable } from "@nestjs/common";
import { z } from "zod";

const QUERY_TIMEOUT_MS = 3_000;
const MAX_LINES = 1_000;

const entrySchema = z
  .tuple([z.string().regex(/^\d+$/), z.string()])
  .rest(z.unknown())
  .transform(([nanoseconds, line]) => ({ at: BigInt(nanoseconds), line }));
const responseSchema = z.object({
  data: z.object({
    resultType: z.literal("streams"),
    result: z.array(z.object({ values: z.array(entrySchema) })),
  }),
});

export interface LogRangeQuery {
  query: string;
  startMs: number;
  endMs: number;
}

@Injectable()
export class LokiService {
  constructor(private readonly lokiUrl: string) {}

  async queryRange({
    query,
    startMs,
    endMs,
  }: LogRangeQuery): Promise<string[]> {
    const url = new URL("/loki/api/v1/query_range", this.lokiUrl);
    url.search = new URLSearchParams({
      query,
      start: new Date(startMs).toISOString(),
      end: new Date(endMs).toISOString(),
      direction: "forward",
      limit: String(MAX_LINES),
    }).toString();
    const response = await fetch(url, {
      signal: AbortSignal.timeout(QUERY_TIMEOUT_MS),
    });
    if (!response.ok) {
      throw new Error(
        `Loki answered ${response.status}: ${await response.text()}`,
      );
    }
    return responseSchema
      .parse(await response.json())
      .data.result.flatMap(({ values }) => values)
      .toSorted((first, second) => Number(first.at - second.at))
      .map(({ line }) => line);
  }
}
