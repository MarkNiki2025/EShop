import { Injectable } from "@nestjs/common";
import { z } from "zod";

const QUERY_TIMEOUT_MS = 3_000;

const pointSchema = z
  .tuple([z.number(), z.string()])
  .transform(([seconds, value]) => ({
    at: new Date(seconds * 1000).toISOString(),
    value: Number(value),
  }));
const labelsSchema = z.record(z.string(), z.string());
const instantResponseSchema = z.object({
  data: z.object({
    resultType: z.literal("vector"),
    result: z.array(z.object({ metric: labelsSchema, value: pointSchema })),
  }),
});
const rangeResponseSchema = z.object({
  data: z.object({
    resultType: z.literal("matrix"),
    result: z.array(
      z.object({ metric: labelsSchema, values: z.array(pointSchema) }),
    ),
  }),
});

export type MetricPoint = z.infer<typeof pointSchema>;

export interface MetricValue {
  labels: Record<string, string>;
  value: number;
}

export interface MetricHistory {
  labels: Record<string, string>;
  points: MetricPoint[];
}

export interface RangeQuery {
  query: string;
  periodSeconds: number;
  stepSeconds: number;
}

@Injectable()
export class PrometheusService {
  constructor(private readonly prometheusUrl: string) {}

  async queryNow(query: string): Promise<MetricValue[]> {
    const body = await this.request("/api/v1/query", { query });
    return instantResponseSchema
      .parse(body)
      .data.result.map(({ metric, value }) => ({
        labels: metric,
        value: value.value,
      }));
  }

  async queryRange({
    query,
    periodSeconds,
    stepSeconds,
  }: RangeQuery): Promise<MetricHistory[]> {
    const end = Math.floor(Date.now() / 1000 / stepSeconds) * stepSeconds;
    const body = await this.request("/api/v1/query_range", {
      query,
      start: String(end - periodSeconds),
      end: String(end),
      step: String(stepSeconds),
    });
    return rangeResponseSchema
      .parse(body)
      .data.result.map(({ metric, values }) => ({
        labels: metric,
        points: values,
      }));
  }

  private async request(
    path: string,
    parameters: Record<string, string>,
  ): Promise<unknown> {
    const url = new URL(path, this.prometheusUrl);
    url.search = new URLSearchParams(parameters).toString();
    const response = await fetch(url, {
      signal: AbortSignal.timeout(QUERY_TIMEOUT_MS),
    });
    if (!response.ok) {
      throw new Error(`Prometheus answered ${response.status}`);
    }
    return response.json();
  }
}
