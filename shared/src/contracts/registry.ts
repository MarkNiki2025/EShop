import type { z } from "zod";

export type EventSchemas = Record<string, Record<number, z.ZodType>>;

export type SchemaLookup =
  | { ok: true; schema: z.ZodType }
  | { ok: false; reason: "unknown_type" | "unknown_version"; message: string };

export function findPayloadSchema(
  schemas: EventSchemas,
  type: string,
  version: number,
): SchemaLookup {
  const versions = Object.hasOwn(schemas, type) ? schemas[type] : undefined;
  if (!versions) {
    return {
      ok: false,
      reason: "unknown_type",
      message: `Unknown event type "${type}"`,
    };
  }

  const schema = Object.hasOwn(versions, version)
    ? versions[version]
    : undefined;
  if (!schema) {
    return {
      ok: false,
      reason: "unknown_version",
      message: `Unknown version ${version} of event type "${type}"`,
    };
  }

  return { ok: true, schema };
}
