import type { Metadata } from "next";
import { OrdersScreen } from "@/screens/orders/OrdersScreen";

export const metadata: Metadata = { title: "Замовлення" };

export default function Page() {
  return <OrdersScreen />;
}
