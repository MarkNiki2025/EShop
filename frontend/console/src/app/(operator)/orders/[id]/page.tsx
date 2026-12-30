import type { Metadata } from "next";
import { OrderScreen } from "@/screens/order/OrderScreen";

export const metadata: Metadata = { title: "Замовлення" };

export default async function Page({ params }: PageProps<"/orders/[id]">) {
  const { id } = await params;
  return <OrderScreen orderId={id} />;
}
