export const serviceNames = [
  "gateway",
  "orders",
  "inventory",
  "payments",
  "notifications",
  "monitoring",
] as const;

export type ServiceName = (typeof serviceNames)[number];

export function createDatabaseUrl(
  name: ServiceName,
  postgresPort: number,
): string {
  return `postgresql://${name}:eshop@localhost:${postgresPort}/${name}`;
}
