const FEW_LEFT_LIMIT = 5;

export type StockLevel = "inStock" | "fewLeft" | "soldOut";

export function getStockLevel(available: number): StockLevel {
  if (available === 0) {
    return "soldOut";
  }
  return available <= FEW_LEFT_LIMIT ? "fewLeft" : "inStock";
}
