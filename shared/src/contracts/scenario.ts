const SCENARIO_EMAIL_DOMAIN = "@scenario.invalid";

export const scenarioProducts = [
  {
    id: "c4a05000-0000-4000-8000-000000000001",
    name: "Scenario: plenty in stock",
    imageUrl: null,
    category: "other",
    price: 10_000,
    stock: 1_000_000,
  },
  {
    id: "c4a05000-0000-4000-8000-000000000002",
    name: "Scenario: last units",
    imageUrl: null,
    category: "other",
    price: 25_000,
    stock: 100,
  },
] as const;

export const scenarioProductIds: string[] = scenarioProducts.map(
  ({ id }) => id,
);

export function isScenarioProduct(productId: string): boolean {
  return scenarioProductIds.includes(productId);
}

export function createScenarioEmail(orderId: string): string {
  return `${orderId}${SCENARIO_EMAIL_DOMAIN}`;
}

export function isScenarioEmail(email: string): boolean {
  return email.endsWith(SCENARIO_EMAIL_DOMAIN);
}
