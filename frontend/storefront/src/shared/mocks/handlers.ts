import { HttpResponse, http } from "msw";
import { mockProducts } from "@/shared/mocks/products";

export const handlers = [
  http.get("*/products", () => HttpResponse.json(mockProducts)),
];
