import type { Metadata } from "next";
import { ProductsScreen } from "@/screens/products/ProductsScreen";

export const metadata: Metadata = { title: "Товари" };

export default function Page() {
  return <ProductsScreen />;
}
